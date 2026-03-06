import { NextResponse } from "next/server";
import { z } from "zod";
import { fetchGoogleDocSnapshot } from "@/lib/google-docs";

const bodySchema = z.object({
  documentId: z.string().min(1)
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const authHeader = request.headers.get("authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!token) {
      return NextResponse.json({ error: "Missing Google access token." }, { status: 401 });
    }

    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid snapshot request payload." }, { status: 400 });
    }

    const snapshot = await fetchGoogleDocSnapshot(parsed.data.documentId, token);
    return NextResponse.json({ snapshot });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to sync Google Doc snapshot.";

    if (message.includes("401") || message.includes("403")) {
      return NextResponse.json({ error: message }, { status: 401 });
    }

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
