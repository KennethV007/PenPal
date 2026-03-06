import Stripe from "stripe";
import { env } from "@/lib/env";
import { getSubscription } from "@/lib/store";

let stripeClient: Stripe | null = null;

export function getStripe(): Stripe | null {
  if (!env.stripeSecretKey) {
    return null;
  }

  if (!stripeClient) {
    stripeClient = new Stripe(env.stripeSecretKey, {
      apiVersion: "2026-02-25.clover"
    });
  }

  return stripeClient;
}

export function priceIdForPlan(planId: string): string | null {
  if (planId === "pro") {
    return env.stripePriceProMonthly ?? null;
  }

  if (planId === "studio") {
    return env.stripePriceStudioMonthly ?? null;
  }

  return null;
}

export function isAdminOverride(email?: string | null): boolean {
  if (!email) {
    return false;
  }

  return env.adminPremiumEmails.includes(email.toLowerCase());
}

export function getEntitlementStatus(email?: string | null): {
  entitled: boolean;
  source: "admin_override" | "subscription" | "none";
  planId: string | null;
} {
  if (!email) {
    return { entitled: false, source: "none", planId: null };
  }

  if (isAdminOverride(email)) {
    return {
      entitled: true,
      source: "admin_override",
      planId: "studio"
    };
  }

  const sub = getSubscription(email);
  if (sub && ["active", "trialing"].includes(sub.status)) {
    return {
      entitled: true,
      source: "subscription",
      planId: sub.planId
    };
  }

  return { entitled: false, source: "none", planId: null };
}
