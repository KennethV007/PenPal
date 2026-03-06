import { NextResponse } from "next/server";
import { z } from "zod";
import { requestCompletion } from "@/lib/openrouter";

const bodySchema = z.object({
  documentId: z.string().min(1),
  cursorPosition: z.number().int().nonnegative(),
  prefixText: z.string().min(1)
});

function fallbackCompletion(prefixText: string): string {
  const trimmed = prefixText.trim();

  if (!trimmed) {
    return "Start with a vivid opening sentence.";
  }

  if (trimmed.endsWith(".")) {
    return " Then connect the idea to your next argument.";
  }

  return " and make the sentence more specific.";
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const completion = await requestCompletion(parsed.data.prefixText);

    return NextResponse.json({
      completion: completion ?? fallbackCompletion(parsed.data.prefixText)
    });
  } catch {
    return NextResponse.json({ error: "Unable to generate completion." }, { status: 500 });
  }
}
