import { NextResponse } from "next/server";
import { z } from "zod";
import { env } from "@/lib/env";
import { getStripe, priceIdForPlan } from "@/lib/billing";

const bodySchema = z.object({
  planId: z.enum(["pro", "studio"]),
  email: z.string().email()
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid checkout request." }, { status: 400 });
    }

    const stripe = getStripe();
    if (!stripe) {
      return NextResponse.json({
        error: "Stripe is not configured. Add STRIPE_SECRET_KEY and plan price IDs to enable checkout."
      }, { status: 503 });
    }

    const priceId = priceIdForPlan(parsed.data.planId);
    if (!priceId) {
      return NextResponse.json({ error: "Missing Stripe price ID for requested plan." }, { status: 500 });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      customer_email: parsed.data.email,
      success_url: `${env.appUrl}/app?checkout=success`,
      cancel_url: `${env.appUrl}/pricing?checkout=cancelled`,
      metadata: {
        planId: parsed.data.planId
      }
    });

    if (!session.url) {
      return NextResponse.json({ error: "Stripe did not return a checkout URL." }, { status: 500 });
    }

    return NextResponse.json({ checkoutUrl: session.url });
  } catch {
    return NextResponse.json({ error: "Unable to create checkout session." }, { status: 500 });
  }
}
