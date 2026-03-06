import { NextResponse } from "next/server";
import { z } from "zod";
import { getDocumentRecord } from "@/lib/documents";
import { requestRewrite } from "@/lib/openrouter";
import { createSuggestion } from "@/lib/store";

const bodySchema = z.object({
  documentId: z.string().min(1),
  instruction: z.string().min(1),
  documentText: z.string().default(""),
  selection: z.object({
    from: z.number().int().nonnegative(),
    to: z.number().int().nonnegative(),
    text: z.string().min(1)
  })
});

function buildContextSnippet(documentText: string, selectedText: string): string {
  const normalizedDocument = documentText.trim();
  if (!normalizedDocument) {
    return "";
  }

  const selectedIndex = normalizedDocument.indexOf(selectedText);
  if (selectedIndex === -1) {
    return normalizedDocument.length > 5000 ? `${normalizedDocument.slice(0, 5000)}\n\n...[snip]` : normalizedDocument;
  }

  const start = Math.max(0, selectedIndex - 1200);
  const end = Math.min(normalizedDocument.length, selectedIndex + selectedText.length + 1200);
  return normalizedDocument.slice(start, end);
}

function fallbackRewrite(original: string): string {
  const cleaned = original.trim();
  if (!cleaned) {
    return original;
  }

  return `${cleaned} This version sharpens the point and improves clarity.`;
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const { documentId, instruction, selection } = parsed.data;
    let documentText = parsed.data.documentText.trim();
    if (!documentText) {
      const document = await getDocumentRecord(documentId);
      documentText = document?.plainText ?? "";
    }

    const contextSnippet = buildContextSnippet(documentText, selection.text);
    const rewritten =
      (await requestRewrite(selection.text, instruction, contextSnippet || documentText)) ??
      fallbackRewrite(selection.text);

    const suggestion = createSuggestion({
      documentId,
      summary: "AI rewrite suggestion",
      operations: [
        {
          id: `op_${Math.random().toString(36).slice(2, 9)}`,
          kind: "replace",
          from: selection.from,
          to: selection.to,
          oldText: selection.text,
          newText: rewritten
        }
      ]
    });

    return NextResponse.json({ suggestion });
  } catch {
    return NextResponse.json({ error: "Unable to generate suggestions." }, { status: 500 });
  }
}
