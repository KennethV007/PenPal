import { NextResponse } from "next/server";
import { z } from "zod";
import { getDocumentRecord } from "@/lib/documents";
import { requestChat } from "@/lib/openrouter";

const bodySchema = z.object({
  documentId: z.string().min(1),
  messages: z.array(
    z.object({
      role: z.enum(["system", "assistant", "user"]),
      content: z.string().min(1)
    })
  ),
  selection: z.string().optional(),
  contextWindow: z.string().optional(),
  documentText: z.string().optional()
});

function buildCanvasContext(rawText: string): string {
  if (rawText.length <= 12000) {
    return rawText;
  }

  const head = rawText.slice(0, 8000);
  const tail = rawText.slice(-3500);
  return `${head}\n\n...[canvas truncated for token limits]...\n\n${tail}`;
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const { documentId, messages, selection, contextWindow, documentText } = parsed.data;

    let canvasText = documentText?.trim() || contextWindow?.trim() || "";
    if (!canvasText) {
      const document = await getDocumentRecord(documentId);
      canvasText = document?.plainText?.trim() ?? "";
    }

    const canvasContext = canvasText ? buildCanvasContext(canvasText) : "";

    const systemPrompt = [
      "You are PenPal, an expert writing assistant.",
      "Be concise, actionable, and preserve the user's voice.",
      "You have read access to the user's current writing canvas provided below.",
      selection ? `Selected text:\n${selection}` : "",
      canvasContext ? `Canvas content:\n${canvasContext}` : "Canvas content is currently empty."
    ]
      .filter(Boolean)
      .join("\n\n");

    const reply = await requestChat([
      {
        role: "system",
        content: systemPrompt
      },
      ...messages
    ]);

    if (!reply) {
      return NextResponse.json({
        reply: "I can help with structure, tone, and edits, but live model access is unavailable. Check OPENROUTER_API_KEY.",
        canvasAccess: Boolean(canvasText),
        canvasChars: canvasText.length
      });
    }

    return NextResponse.json({
      reply,
      canvasAccess: Boolean(canvasText),
      canvasChars: canvasText.length
    });
  } catch {
    return NextResponse.json({ error: "Unable to process chat request." }, { status: 500 });
  }
}
