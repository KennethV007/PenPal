import { NextResponse } from "next/server";
import Stripe from "stripe";
import { env } from "@/lib/env";
import { getStripe } from "@/lib/billing";
import { setSubscription } from "@/lib/store";

export async function POST(request: Request): Promise<NextResponse> {
  const stripe = getStripe();
  if (!stripe || !env.stripeWebhookSecret) {
    return NextResponse.json({ error: "Stripe webhook is not configured." }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing Stripe signature." }, { status: 400 });
  }

  try {
    const payload = await request.text();
    const event = stripe.webhooks.constructEvent(payload, signature, env.stripeWebhookSecret);

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const email = session.customer_email;
      const planId = session.metadata?.planId;
      if (email && planId) {
        setSubscription(email, planId, "active");
      }
    }

    if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
      const subscription = event.data.object as Stripe.Subscription;
      const customer = await stripe.customers.retrieve(subscription.customer as string);
      const email = "email" in customer ? customer.email : null;
      const planId = subscription.items.data[0]?.price?.nickname ?? subscription.items.data[0]?.price?.id ?? "pro";

      if (email) {
        setSubscription(email, String(planId), subscription.status);
      }
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Invalid webhook signature or payload." }, { status: 400 });
  }
}
