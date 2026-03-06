export const env = {
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  openRouterApiKey: process.env.OPENROUTER_API_KEY,
  openRouterChatModel: process.env.OPENROUTER_CHAT_MODEL ?? "openai/gpt-4o-mini",
  openRouterCompletionModel: process.env.OPENROUTER_COMPLETION_MODEL ?? "openai/gpt-4o-mini",
  stripeSecretKey: process.env.STRIPE_SECRET_KEY,
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  stripePriceProMonthly: process.env.STRIPE_PRICE_ID_PRO_MONTHLY,
  stripePriceStudioMonthly: process.env.STRIPE_PRICE_ID_STUDIO_MONTHLY,
  adminPremiumEmails: (process.env.ADMIN_PREMIUM_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)
};
