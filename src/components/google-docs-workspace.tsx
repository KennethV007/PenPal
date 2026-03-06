"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage, SuggestionGroup } from "@/lib/types";
import type { GoogleDocSnapshot } from "@/lib/google-docs";
import { createId } from "@/lib/utils";

declare global {
  interface Window {
    google?: any;
    gapi?: any;
  }
}

const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/documents.readonly",
  "https://www.googleapis.com/auth/drive.readonly"
].join(" ");

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const GOOGLE_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_API_KEY ?? "";

interface PickedDoc {
  id: string;
  title: string;
  url: string;
}

function loadScript(id: string, src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.getElementById(id)) {
      resolve();
      return;
    }

    const script = document.createElement("script");
    script.id = id;
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
    document.head.appendChild(script);
  });
}

export function GoogleDocsWorkspace() {
  const [scriptsReady, setScriptsReady] = useState(false);
  const [pickerReady, setPickerReady] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [selectedDoc, setSelectedDoc] = useState<PickedDoc | null>(null);
  const [snapshot, setSnapshot] = useState<GoogleDocSnapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectionPaste, setSelectionPaste] = useState("");
  const [activeSuggestion, setActiveSuggestion] = useState<SuggestionGroup | null>(null);
  const [error, setError] = useState<string | null>(null);
  const tokenClientRef = useRef<any>(null);

  useEffect(() => {
    let mounted = true;

    async function prepareGoogle(): Promise<void> {
      try {
        await Promise.all([
          loadScript("google-gsi-client", "https://accounts.google.com/gsi/client"),
          loadScript("google-api-client", "https://apis.google.com/js/api.js")
        ]);

        if (!mounted) {
          return;
        }

        setScriptsReady(true);

        window.gapi?.load("picker", () => {
          if (mounted) {
            setPickerReady(true);
          }
        });
      } catch (scriptError) {
        if (!mounted) {
          return;
        }

        const message = scriptError instanceof Error ? scriptError.message : "Failed to load Google scripts.";
        setError(message);
      }
    }

    void prepareGoogle();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!scriptsReady || !GOOGLE_CLIENT_ID || !window.google?.accounts?.oauth2) {
      return;
    }

    tokenClientRef.current = window.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: GOOGLE_SCOPES,
      callback: (response: { access_token?: string; error?: string }) => {
        if (response.error || !response.access_token) {
          setError(response.error ?? "Google auth failed.");
          return;
        }

        setAccessToken(response.access_token);
        setError(null);
      }
    });
  }, [scriptsReady]);

  function connectGoogle(): void {
    if (!GOOGLE_CLIENT_ID) {
      setError("Missing NEXT_PUBLIC_GOOGLE_CLIENT_ID.");
      return;
    }

    if (!tokenClientRef.current) {
      setError("Google auth client is not initialized yet.");
      return;
    }

    tokenClientRef.current.requestAccessToken({
      prompt: accessToken ? "" : "consent"
    });
  }

  function openPicker(): void {
    if (!pickerReady || !window.google?.picker) {
      setError("Google Picker is not ready yet.");
      return;
    }

    if (!GOOGLE_API_KEY) {
      setError("Missing NEXT_PUBLIC_GOOGLE_API_KEY.");
      return;
    }

    if (!accessToken) {
      setError("Connect Google account first.");
      return;
    }

    const docsView = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS)
      .setIncludeFolders(false)
      .setSelectFolderEnabled(false);

    const picker = new window.google.picker.PickerBuilder()
      .addView(docsView)
      .setOAuthToken(accessToken)
      .setDeveloperKey(GOOGLE_API_KEY)
      .setCallback((data: Record<string, unknown>) => {
        const action = data[window.google?.picker?.Response.ACTION ?? "action"] as string | undefined;
        if (action !== window.google?.picker?.Action.PICKED) {
          return;
        }

        const docs = data[window.google?.picker?.Response.DOCUMENTS ?? "docs"] as Array<Record<string, unknown>>;
        const firstDoc = docs?.[0];
        if (!firstDoc) {
          return;
        }

        const id = String(firstDoc.id ?? "");
        const title = String(firstDoc.name ?? firstDoc.title ?? "Untitled Google Doc");

        if (!id) {
          return;
        }

        const url = `https://docs.google.com/document/d/${id}/edit`;
        setSelectedDoc({ id, title, url });
        setSnapshot(null);
        setMessages([]);
        setActiveSuggestion(null);
        setError(null);
      })
      .build();

    picker.setVisible(true);
  }

  async function refreshSnapshot(): Promise<void> {
    if (!selectedDoc) {
      setError("Pick a Google Doc first.");
      return;
    }

    if (!accessToken) {
      setError("Connect Google account first.");
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/google-docs/snapshot", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({ documentId: selectedDoc.id })
      });

      const data = (await response.json()) as { snapshot?: GoogleDocSnapshot; error?: string };
      if (!response.ok || !data.snapshot) {
        throw new Error(data.error ?? "Unable to refresh Google Doc snapshot.");
      }

      setSnapshot(data.snapshot);
    } catch (snapshotError) {
      const message = snapshotError instanceof Error ? snapshotError.message : "Unable to sync document.";
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  function addMessage(role: ChatMessage["role"], content: string): void {
    setMessages((previous) => [
      ...previous,
      {
        id: createId("gmsg"),
        role,
        content,
        createdAt: new Date().toISOString()
      }
    ]);
  }

  async function sendChat(): Promise<void> {
    if (!chatInput.trim()) {
      return;
    }

    if (!selectedDoc || !snapshot) {
      setError("Refresh Google Doc snapshot first.");
      return;
    }

    const content = chatInput;
    addMessage("user", content);
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId: selectedDoc.id,
          messages: [...messages, { role: "user", content }],
          selection: selectionPaste.trim() || undefined,
          contextWindow: snapshot.text,
          documentText: snapshot.text
        })
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error ?? "Chat request failed.");
      }

      addMessage("assistant", data.reply);
      setChatInput("");
    } catch (chatError) {
      const message = chatError instanceof Error ? chatError.message : "Assistant is unavailable.";
      setError(message);
      addMessage("assistant", `Error: ${message}`);
    } finally {
      setBusy(false);
    }
  }

  async function requestSuggestion(): Promise<void> {
    if (!selectedDoc || !snapshot) {
      setError("Refresh Google Doc snapshot first.");
      return;
    }

    const selectedText = selectionPaste.trim();
    if (!selectedText) {
      setError("Paste selected Google Doc text before requesting an AI rewrite.");
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/ai/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId: selectedDoc.id,
          instruction: "Rewrite this section for clarity while preserving tone.",
          documentText: snapshot.text,
          selection: {
            from: 0,
            to: selectedText.length,
            text: selectedText
          }
        })
      });

      const data = (await response.json()) as { suggestion?: SuggestionGroup; error?: string };
      if (!response.ok || !data.suggestion) {
        throw new Error(data.error ?? "Suggestion request failed.");
      }

      setActiveSuggestion(data.suggestion);
    } catch (suggestionError) {
      const message = suggestionError instanceof Error ? suggestionError.message : "Suggestion request failed.";
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  async function copySuggestionToClipboard(): Promise<void> {
    const newText = activeSuggestion?.operations[0]?.newText;
    if (!newText) {
      return;
    }

    try {
      await navigator.clipboard.writeText(newText);
      addMessage("assistant", "Suggestion copied. Paste it into your Google Doc.");
    } catch {
      setError("Unable to copy suggestion to clipboard.");
    }
  }

  return (
    <main className="workspacePage">
      <section className="editorPane">
        <header className="editorHeader">
          <div className="editorTitleWrap">
            <h1>Google Docs Mode</h1>
            <p className="saveStatus">
              {snapshot ? `Last synced: ${new Date(snapshot.syncedAt).toLocaleString()}` : "No snapshot synced yet"}
            </p>
          </div>
          <div className="actionRow">
            <button type="button" className="secondaryButton" onClick={connectGoogle} disabled={busy || !scriptsReady}>
              {accessToken ? "Reconnect Google" : "Connect Google"}
            </button>
            <button type="button" className="secondaryButton" onClick={openPicker} disabled={busy || !accessToken || !pickerReady}>
              Pick a Doc
            </button>
            <button
              type="button"
              className="secondaryButton"
              onClick={() => selectedDoc && window.open(selectedDoc.url, "_blank", "noopener,noreferrer")}
              disabled={!selectedDoc}
            >
              Open in Google Docs
            </button>
            <button type="button" className="primaryButton" onClick={() => void refreshSnapshot()} disabled={busy || !selectedDoc}>
              {busy ? "Syncing..." : "Refresh from Google"}
            </button>
          </div>
        </header>

        <section className="googleDocPanel">
          <p>
            Selected doc: <strong>{selectedDoc?.title ?? "None"}</strong>
          </p>
          <label htmlFor="selectionPaste">Paste selected Google Doc text for targeted AI edits</label>
          <textarea
            id="selectionPaste"
            value={selectionPaste}
            onChange={(event) => setSelectionPaste(event.target.value)}
            rows={5}
            placeholder="Copy a passage from Google Docs and paste it here..."
          />
          <div className="actionRow">
            <button type="button" className="secondaryButton" onClick={() => void requestSuggestion()} disabled={busy || !snapshot}>
              Suggest Rewrite for Pasted Text
            </button>
          </div>
        </section>

        <section className="googleDocPanel">
          <h2>Snapshot Preview</h2>
          {snapshot ? <pre className="snapshotText">{snapshot.text || "(Document is empty)"}</pre> : <p>Connect and sync a document to preview content here.</p>}
        </section>
      </section>

      <aside className="chatPane">
        <section className="panelSection">
          <h2>AI Sidecar</h2>
          <div className="messageList">
            {messages.length === 0 ? <p>Ask questions about the synced Google Doc snapshot.</p> : null}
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
              void sendChat();
            }}
          >
            <textarea
              value={chatInput}
              onChange={(event) => setChatInput(event.target.value)}
              rows={4}
              placeholder="Ask about structure, tone, or revision ideas..."
            />
            <button type="submit" className="primaryButton" disabled={busy || !chatInput.trim() || !snapshot}>
              Send
            </button>
          </form>
        </section>

        {activeSuggestion ? (
          <section className="panelSection">
            <h3>Rewrite Suggestion</h3>
            <p className="diffDelete">{activeSuggestion.operations[0]?.oldText}</p>
            <p className="diffAdd">{activeSuggestion.operations[0]?.newText}</p>
            <div className="actionRow">
              <button type="button" className="primaryButton" onClick={() => void copySuggestionToClipboard()}>
                Copy Suggestion
              </button>
              <button type="button" className="secondaryButton" onClick={() => setActiveSuggestion(null)}>
                Dismiss
              </button>
            </div>
          </section>
        ) : null}

        {error ? <p className="errorText">{error}</p> : null}
      </aside>
    </main>
  );
}
