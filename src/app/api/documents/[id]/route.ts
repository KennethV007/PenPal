import { NextResponse } from "next/server";
import { z } from "zod";
import { getDocumentRecord, updateDocumentRecord } from "@/lib/documents";

const updateSchema = z.object({
  title: z.string().min(1).optional(),
  contentJson: z.record(z.string(), z.unknown()),
  plainText: z.string().default("")
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { id } = await params;

  try {
    const document = await getDocumentRecord(id);
    if (!document) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    return NextResponse.json({ document });
  } catch {
    return NextResponse.json({ error: "Unable to load document." }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { id } = await params;

  try {
    const parsed = updateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid document update payload." }, { status: 400 });
    }

    const document = await updateDocumentRecord(id, parsed.data);
    if (!document) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    return NextResponse.json({ document });
  } catch {
    return NextResponse.json({ error: "Unable to save document." }, { status: 500 });
  }
}
