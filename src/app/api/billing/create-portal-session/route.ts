import { NextResponse } from "next/server";
import { z } from "zod";
import { env } from "@/lib/env";
import { getStripe } from "@/lib/billing";

const bodySchema = z.object({
  customerId: z.string().min(1)
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid portal request." }, { status: 400 });
    }

    const stripe = getStripe();
    if (!stripe) {
      return NextResponse.json({ error: "Stripe is not configured." }, { status: 503 });
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: parsed.data.customerId,
      return_url: `${env.appUrl}/app`
    });

    return NextResponse.json({ portalUrl: session.url });
  } catch {
    return NextResponse.json({ error: "Unable to create portal session." }, { status: 500 });
  }
}
