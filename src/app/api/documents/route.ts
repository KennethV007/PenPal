import { NextResponse } from "next/server";
import { z } from "zod";
import { createDocumentRecord, DEFAULT_DOCUMENT_JSON } from "@/lib/documents";

const createSchema = z.object({
  id: z.string().min(1).optional(),
  title: z.string().min(1).optional(),
  contentJson: z.record(z.string(), z.unknown()).optional(),
  plainText: z.string().optional()
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const raw = await request.json().catch(() => ({}));
    const parsed = createSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid document payload." }, { status: 400 });
    }

    const document = await createDocumentRecord({
      id: parsed.data.id,
      title: parsed.data.title ?? "Untitled Draft",
      contentJson: parsed.data.contentJson ?? DEFAULT_DOCUMENT_JSON,
      plainText: parsed.data.plainText ?? ""
    });

    return NextResponse.json({ document }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to create document." }, { status: 500 });
  }
}
