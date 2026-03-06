import type { PricingTier } from "@/lib/types";

export const PRICING_TIERS: PricingTier[] = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    description: "Write with core AI assistance and experiment with your workflow.",
    features: [
      "3 AI chats per day",
      "Basic tab completion",
      "Single document workspace",
      "Community support"
    ],
    cta: "Start Free"
  },
  {
    id: "pro",
    name: "Pro",
    price: "$19/mo",
    description: "For serious writers who need fast drafting and reliable AI edits.",
    features: [
      "Unlimited AI chats",
      "Advanced suggestion mode",
      "Priority model routing",
      "Version history"
    ],
    cta: "Choose Pro",
    stripePriceEnv: "STRIPE_PRICE_ID_PRO_MONTHLY"
  },
  {
    id: "studio",
    name: "Studio",
    price: "$49/mo",
    description: "For power users and teams preparing for collaboration workflows.",
    features: [
      "Everything in Pro",
      "Higher model limits",
      "Team-ready controls",
      "Priority support"
    ],
    cta: "Choose Studio",
    stripePriceEnv: "STRIPE_PRICE_ID_STUDIO_MONTHLY"
  }
];
