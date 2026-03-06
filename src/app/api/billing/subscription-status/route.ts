import { NextResponse } from "next/server";
import { getEntitlementStatus } from "@/lib/billing";

export async function GET(request: Request): Promise<NextResponse> {
  const url = new URL(request.url);
  const email =
    url.searchParams.get("email") ?? request.headers.get("x-user-email") ?? process.env.NEXT_PUBLIC_DEMO_EMAIL ?? null;

  const status = getEntitlementStatus(email);

  return NextResponse.json({
    email,
    ...status
  });
}
