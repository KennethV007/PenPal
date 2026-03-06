"use client";

import type { Editor } from "@tiptap/react";

const FONT_FAMILIES = [
  "Arial",
  "Georgia",
  "Times New Roman",
  "Verdana",
  "Tahoma",
  "Trebuchet MS",
  "Courier New",
  "Garamond"
];

const FONT_SIZES = ["10px", "11px", "12px", "14px", "16px", "18px", "24px", "30px", "36px"];
const LINE_HEIGHTS = ["1", "1.15", "1.5", "2"];

interface EditorToolbarProps {
  editor: Editor;
  busy?: boolean;
}

function headingValue(editor: Editor): string {
  if (editor.isActive("heading", { level: 1 })) {
    return "h1";
  }
  if (editor.isActive("heading", { level: 2 })) {
    return "h2";
  }
  if (editor.isActive("heading", { level: 3 })) {
    return "h3";
  }
  return "paragraph";
}

export function EditorToolbar({ editor, busy = false }: EditorToolbarProps) {
  const paragraphAttrs = editor.getAttributes("paragraph");
  const headingAttrs = editor.getAttributes("heading");
  const blockAttrs = editor.isActive("heading") ? headingAttrs : paragraphAttrs;

  const activeFontFamily = (editor.getAttributes("textStyle").fontFamily as string | undefined) ?? "Arial";
  const activeFontSize = (editor.getAttributes("textStyle").fontSize as string | undefined) ?? "16px";
  const activeLineHeight = (blockAttrs.lineHeight as string | undefined) ?? "1.5";
  const activeIndent = Number(blockAttrs.indent ?? 0);

  function setLink(): void {
    const currentUrl = editor.getAttributes("link").href as string | undefined;
    const href = window.prompt("Enter URL", currentUrl ?? "https://");
    if (!href) {
      editor.chain().focus().unsetLink().run();
      return;
    }

    editor.chain().focus().setLink({ href }).run();
  }

  return (
    <div className="editorToolbar" role="toolbar" aria-label="Document formatting toolbar">
      <div className="toolbarGroup">
        <select
          value={headingValue(editor)}
          disabled={busy}
          onChange={(event) => {
            const value = event.target.value;
            if (value === "paragraph") {
              editor.chain().focus().setParagraph().run();
              return;
            }

            const level = Number.parseInt(value.replace("h", ""), 10) as 1 | 2 | 3;
            editor.chain().focus().toggleHeading({ level }).run();
          }}
        >
          <option value="paragraph">Paragraph</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
        </select>

        <select
          value={activeFontFamily}
          disabled={busy}
          onChange={(event) => editor.chain().focus().setFontFamily(event.target.value).run()}
        >
          {FONT_FAMILIES.map((font) => (
            <option key={font} value={font}>
              {font}
            </option>
          ))}
        </select>

        <select
          value={activeFontSize}
          disabled={busy}
          onChange={(event) => editor.chain().focus().setFontSize(event.target.value).run()}
        >
          {FONT_SIZES.map((size) => (
            <option key={size} value={size}>
              {size.replace("px", "")}
            </option>
          ))}
        </select>

        <select
          value={activeLineHeight}
          disabled={busy}
          onChange={(event) => editor.chain().focus().setLineHeight(event.target.value).run()}
        >
          {LINE_HEIGHTS.map((lineHeight) => (
            <option key={lineHeight} value={lineHeight}>
              {lineHeight}
            </option>
          ))}
        </select>
      </div>

      <div className="toolbarGroup">
        <button
          type="button"
          className={`toolbarButton ${editor.isActive("bold") ? "active" : ""}`}
          onClick={() => editor.chain().focus().toggleBold().run()}
          disabled={busy}
        >
          B
        </button>
        <button
          type="button"
          className={`toolbarButton ${editor.isActive("italic") ? "active" : ""}`}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          disabled={busy}
        >
          I
        </button>
        <button
          type="button"
          className={`toolbarButton ${editor.isActive("underline") ? "active" : ""}`}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          disabled={busy}
        >
          U
        </button>

        <input
          type="color"
          title="Text color"
          onChange={(event) => editor.chain().focus().setColor(event.target.value).run()}
          disabled={busy}
        />
        <input
          type="color"
          title="Highlight color"
          onChange={(event) => editor.chain().focus().setHighlight({ color: event.target.value }).run()}
          disabled={busy}
        />
      </div>

      <div className="toolbarGroup">
        <button type="button" className="toolbarButton" onClick={() => editor.chain().focus().setTextAlign("left").run()} disabled={busy}>
          Left
        </button>
        <button
          type="button"
          className="toolbarButton"
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
          disabled={busy}
        >
          Center
        </button>
        <button
          type="button"
          className="toolbarButton"
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
          disabled={busy}
        >
          Right
        </button>
        <button
          type="button"
          className="toolbarButton"
          onClick={() => editor.chain().focus().setTextAlign("justify").run()}
          disabled={busy}
        >
          Justify
        </button>
      </div>

      <div className="toolbarGroup">
        <button
          type="button"
          className={`toolbarButton ${editor.isActive("bulletList") ? "active" : ""}`}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          disabled={busy}
        >
          Bullets
        </button>
        <button
          type="button"
          className={`toolbarButton ${editor.isActive("orderedList") ? "active" : ""}`}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          disabled={busy}
        >
          Numbers
        </button>
        <button
          type="button"
          className={`toolbarButton ${editor.isActive("blockquote") ? "active" : ""}`}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          disabled={busy}
        >
          Quote
        </button>
        <button
          type="button"
          className={`toolbarButton ${editor.isActive("link") ? "active" : ""}`}
          onClick={setLink}
          disabled={busy}
        >
          Link
        </button>
      </div>

      <div className="toolbarGroup">
        <button type="button" className="toolbarButton" onClick={() => editor.chain().focus().outdent().run()} disabled={busy || activeIndent <= 0}>
          Outdent
        </button>
        <button type="button" className="toolbarButton" onClick={() => editor.chain().focus().indent().run()} disabled={busy || activeIndent >= 7}>
          Indent
        </button>
        <button type="button" className="toolbarButton" onClick={() => editor.chain().focus().undo().run()} disabled={busy || !editor.can().undo()}>
          Undo
        </button>
        <button type="button" className="toolbarButton" onClick={() => editor.chain().focus().redo().run()} disabled={busy || !editor.can().redo()}>
          Redo
        </button>
      </div>
    </div>
  );
}
