import { NextResponse } from "next/server";
import { updateSuggestionStatus } from "@/lib/store";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { id } = await params;
  const updated = updateSuggestionStatus(id, "rejected");

  if (!updated) {
    return NextResponse.json({ error: "Suggestion not found." }, { status: 404 });
  }

  return NextResponse.json({ suggestion: updated });
}
