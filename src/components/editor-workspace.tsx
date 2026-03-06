"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import Underline from "@tiptap/extension-underline";
import FontFamily from "@tiptap/extension-font-family";
import { createId } from "@/lib/utils";
import type { ChatMessage, DocumentPayload, SuggestionGroup } from "@/lib/types";
import { SuggestionDiff } from "@/components/suggestion-diff";
import { EditorToolbar } from "@/components/editor/editor-toolbar";
import { FontSize } from "@/lib/editor/extensions/font-size";
import { LineHeight } from "@/lib/editor/extensions/line-height";
import { ParagraphIndent } from "@/lib/editor/extensions/paragraph-indent";

const INITIAL_CONTENT_JSON: Record<string, unknown> = {
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "Your draft starts here" }]
    },
    {
      type: "paragraph",
      content: [{ type: "text", text: "Write naturally. Highlight text to ask AI questions or request edits." }]
    }
  ]
};

const INITIAL_PLAIN_TEXT = "Your draft starts here\nWrite naturally. Highlight text to ask AI questions or request edits.";

type SaveState = "idle" | "saving" | "saved" | "error";

function getDocumentId(payload: { document?: DocumentPayload }): string {
  return payload.document?.id ?? createId("doc");
}

export function EditorWorkspace() {
  const [documentMeta, setDocumentMeta] = useState<{ id: string; title: string } | null>(null);
  const [initialContentJson, setInitialContentJson] = useState<Record<string, unknown>>(INITIAL_CONTENT_JSON);
  const [title, setTitle] = useState("Untitled Draft");
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeSuggestion, setActiveSuggestion] = useState<SuggestionGroup | null>(null);
  const [busy, setBusy] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [bootstrapping, setBootstrapping] = useState(true);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasLoadedInitialContent = useRef(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] }
      }),
      Placeholder.configure({
        placeholder: "Start writing your next chapter..."
      }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        defaultProtocol: "https"
      }),
      FontFamily.configure({
        types: ["textStyle"]
      }),
      FontSize,
      TextAlign.configure({
        types: ["heading", "paragraph"]
      }),
      LineHeight,
      ParagraphIndent
    ],
    content: INITIAL_CONTENT_JSON,
    editorProps: {
      attributes: {
        class: "editorSurface"
      }
    }
  });

  const documentId = documentMeta?.id;

  const saveDocument = useCallback(
    async (nextTitle?: string): Promise<void> => {
      if (!editor || !documentId) {
        return;
      }

      setSaveState("saving");
      try {
        const response = await fetch(`/api/documents/${documentId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: nextTitle ?? title,
            contentJson: editor.getJSON(),
            plainText: editor.getText()
          })
        });

        if (!response.ok) {
          throw new Error("Save failed");
        }

        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    },
    [documentId, editor, title]
  );

  useEffect(() => {
    let mounted = true;

    async function bootstrap(): Promise<void> {
      setBootstrapping(true);

      try {
        const response = await fetch("/api/documents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: "Untitled Draft",
            contentJson: INITIAL_CONTENT_JSON,
            plainText: INITIAL_PLAIN_TEXT
          })
        });

        const payload = (await response.json()) as { document?: DocumentPayload };
        const id = getDocumentId(payload);

        if (!mounted) {
          return;
        }

        const nextTitle = payload.document?.title ?? "Untitled Draft";
        setDocumentMeta({ id, title: nextTitle });
        setTitle(nextTitle);

        setInitialContentJson((payload.document?.contentJson as Record<string, unknown>) ?? INITIAL_CONTENT_JSON);
      } catch {
        if (!mounted) {
          return;
        }

        const fallbackId = createId("doc");
        setDocumentMeta({ id: fallbackId, title: "Untitled Draft" });
        setTitle("Untitled Draft");
      } finally {
        if (mounted) {
          setBootstrapping(false);
        }
      }
    }

    void bootstrap();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!editor || hasLoadedInitialContent.current) {
      return;
    }

    editor.commands.setContent(initialContentJson);
    hasLoadedInitialContent.current = true;
  }, [editor, initialContentJson]);

  useEffect(() => {
    if (!editor || !documentId) {
      return;
    }

    const updateHandler = (): void => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }

      saveTimer.current = setTimeout(() => {
        void saveDocument();
      }, 800);
    };

    editor.on("update", updateHandler);

    return () => {
      editor.off("update", updateHandler);
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
        saveTimer.current = null;
      }
    };
  }, [documentId, editor, saveDocument]);

  useEffect(() => {
    if (!documentId || !editor || bootstrapping || !hasLoadedInitialContent.current) {
      return;
    }

    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
    }

    saveTimer.current = setTimeout(() => {
      void saveDocument(title);
    }, 500);
  }, [bootstrapping, documentId, editor, saveDocument, title]);

  const requestTabComplete = useCallback(async (): Promise<void> => {
    if (!editor || busy || !documentId) {
      return;
    }

    const from = editor.state.selection.from;
    const prefix = editor.state.doc.textBetween(Math.max(0, from - 180), from, "\n", "\n");

    setBusy(true);
    try {
      const response = await fetch("/api/ai/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId, cursorPosition: from, prefixText: prefix })
      });

      const data = (await response.json()) as { completion?: string; error?: string };
      if (!response.ok || !data.completion) {
        throw new Error(data.error ?? "Completion failed.");
      }

      editor.chain().focus().insertContent(data.completion).run();
    } catch {
      // Intentionally silent in key-driven completion path.
    } finally {
      setBusy(false);
    }
  }, [busy, documentId, editor]);

  useEffect(() => {
    if (!editor) {
      return;
    }

    const element = editor.view.dom;
    const keyHandler = (event: KeyboardEvent): void => {
      if (event.key === "Tab") {
        event.preventDefault();
        void requestTabComplete();
      }
    };

    element.addEventListener("keydown", keyHandler);
    return () => element.removeEventListener("keydown", keyHandler);
  }, [editor, requestTabComplete]);

  function addMessage(role: ChatMessage["role"], content: string): void {
    setMessages((previous) => [
      ...previous,
      {
        id: createId("msg"),
        role,
        content,
        createdAt: new Date().toISOString()
      }
    ]);
  }

  async function sendChat(content: string, selection?: string): Promise<void> {
    if (!content.trim() || !documentId) {
      return;
    }

    const livePlainText = editor?.getText() ?? "";

    addMessage("user", content);
    setBusy(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId,
          messages: [...messages, { role: "user", content }],
          selection,
          contextWindow: livePlainText,
          documentText: livePlainText
        })
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error ?? "Chat failed.");
      }

      addMessage("assistant", data.reply);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Assistant is unavailable.";
      addMessage("assistant", `Error: ${message}`);
    } finally {
      setBusy(false);
      setChatInput("");
    }
  }

  async function askAboutSelection(): Promise<void> {
    if (!editor) {
      return;
    }

    const { from, to } = editor.state.selection;
    if (from === to) {
      addMessage("assistant", "Select text first, then ask about selection.");
      return;
    }

    const selected = editor.state.doc.textBetween(from, to, "\n", "\n");
    const contextBefore = editor.state.doc.textBetween(Math.max(0, from - 220), from, "\n", "\n");
    const contextAfter = editor.state.doc.textBetween(to, Math.min(editor.state.doc.content.size, to + 220), "\n", "\n");

    const prompt = `Please explain or improve this selection:\n\n${selected}\n\nContext:\n${contextBefore}\n${contextAfter}`;
    await sendChat(prompt, selected);
  }

  async function requestSuggestion(): Promise<void> {
    if (!editor || !documentId) {
      return;
    }

    const { from, to } = editor.state.selection;
    if (from === to) {
      addMessage("assistant", "Select text before requesting AI edits.");
      return;
    }

    const selected = editor.state.doc.textBetween(from, to, "\n", "\n");
    const livePlainText = editor.getText();

    setBusy(true);
    try {
      const response = await fetch("/api/ai/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId,
          instruction: "Rewrite this section for clarity while preserving tone.",
          documentText: livePlainText,
          selection: { from, to, text: selected }
        })
      });

      const data = (await response.json()) as { suggestion?: SuggestionGroup; error?: string };
      if (!response.ok || !data.suggestion) {
        throw new Error(data.error ?? "No suggestion returned.");
      }

      setActiveSuggestion(data.suggestion);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Suggestion request failed.";
      addMessage("assistant", `Error: ${message}`);
    } finally {
      setBusy(false);
    }
  }

  async function applySuggestion(): Promise<void> {
    if (!editor || !activeSuggestion) {
      return;
    }

    const operation = activeSuggestion.operations[0];
    if (!operation) {
      return;
    }

    setBusy(true);
    try {
      await fetch(`/api/suggestions/${activeSuggestion.id}/apply`, { method: "POST" });

      editor
        .chain()
        .focus()
        .setTextSelection({ from: operation.from, to: operation.to })
        .insertContent(operation.newText)
        .run();

      addMessage("assistant", "Suggestion applied to your draft.");
      setActiveSuggestion(null);
    } finally {
      setBusy(false);
    }
  }

  async function rejectSuggestion(): Promise<void> {
    if (!activeSuggestion) {
      return;
    }

    setBusy(true);
    try {
      await fetch(`/api/suggestions/${activeSuggestion.id}/reject`, { method: "POST" });
      addMessage("assistant", "Suggestion rejected. Your draft was left unchanged.");
      setActiveSuggestion(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="workspacePage">
      <section className="editorPane">
        <header className="editorHeader">
          <div className="editorTitleWrap">
            <input
              type="text"
              className="docTitleInput"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Untitled Draft"
              aria-label="Document title"
            />
            <p className="saveStatus">{bootstrapping ? "Loading..." : saveState === "saving" ? "Saving..." : saveState === "saved" ? "Saved" : saveState === "error" ? "Save failed" : "Ready"}</p>
          </div>
          <div className="actionRow">
            <button type="button" className="secondaryButton" onClick={askAboutSelection} disabled={busy || !documentId}>
              Ask About Selection
            </button>
            <button type="button" className="secondaryButton" onClick={requestSuggestion} disabled={busy || !documentId}>
              Suggest Edits
            </button>
          </div>
        </header>

        {editor ? <EditorToolbar editor={editor} busy={busy || bootstrapping} /> : null}
        <EditorContent editor={editor} />
      </section>

      <aside className="chatPane">
        <section className="panelSection">
          <h2>AI Chat</h2>
          <div className="messageList">
            {messages.length === 0 ? <p>Ask the assistant to refine tone, structure, or voice.</p> : null}
            {messages.map((message) => (
              <article key={message.id} className={`chatBubble ${message.role}`}>
                <strong>{message.role === "assistant" ? "PenPal" : "You"}</strong>
                <p>{message.content}</p>
              </article>
            ))}
          </div>
          <form
            className="chatForm"
            onSubmit={(event) => {
              event.preventDefault();
              void sendChat(chatInput);
            }}
          >
            <textarea
              value={chatInput}
              onChange={(event) => setChatInput(event.target.value)}
              placeholder="Ask PenPal to improve this draft..."
              rows={4}
            />
            <button type="submit" className="primaryButton" disabled={busy || !chatInput.trim() || !documentId}>
              Send
            </button>
          </form>
        </section>

        {activeSuggestion ? (
          <SuggestionDiff suggestion={activeSuggestion} onApply={applySuggestion} onReject={rejectSuggestion} loading={busy} />
        ) : null}
      </aside>
    </main>
  );
}
