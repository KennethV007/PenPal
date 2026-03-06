# PenPal End-to-End Build Plan (Implemented Baseline)

## Summary
PenPal is implemented as a Next.js SaaS foundation with:
- central TipTap writing editor
- right-side AI chat (OpenRouter-backed)
- tab-complete endpoint and editor key trigger
- approval-gated AI suggestion workflow
- red strikethrough deletions + green additions preview
- marketing pages with pricing tiers and dark/light theming
- Stripe checkout/portal/webhook APIs
- developer premium bypass via admin email allowlist

## Scope
### In scope (current baseline)
- Single-user workspace flow
- Selection-aware AI chat
- Suggestion request + approve/reject flow
- Waitlist capture endpoint
- Pricing page with checkout CTA
- Stripe status endpoint + webhook handling path
- Prisma schema for production persistence model

### Deferred
- Google Docs import/export sync (Phase 2)
- Realtime collaboration runtime (future)
- Full production auth/session wiring
- Durable DB persistence across all API routes

## Architecture
- Frontend: Next.js App Router + TypeScript
- Editor: TipTap (StarterKit + Placeholder)
- AI: OpenRouter through server-side API routes
- Billing: Stripe via server routes and webhook verification
- Data model: Prisma schema aligned with docs/chat/suggestions/subscriptions
- Theme: global light/dark toggle persisted in localStorage

## APIs
- `POST /api/ai/chat`
- `POST /api/ai/complete`
- `POST /api/ai/suggestions`
- `POST /api/suggestions/:id/apply`
- `POST /api/suggestions/:id/reject`
- `POST /api/waitlist`
- `POST /api/billing/create-checkout-session`
- `POST /api/billing/create-portal-session`
- `GET /api/billing/subscription-status`
- `POST /api/stripe/webhook`

## Data Model (Prisma)
- `User`
- `Document`
- `DocumentVersion`
- `ChatThread`
- `ChatMessage`
- `SuggestionGroup`
- `SuggestionOp`
- `Subscription`
- `Entitlement`
- `AdminOverride`
- `WaitlistLead`

## Billing and Free Dev Testing
- Stripe enabled in API layer.
- Non-production should use Stripe test keys.
- Admin emails in `ADMIN_PREMIUM_EMAILS` are treated as premium without checkout.
- Entitlement source is surfaced by `/api/billing/subscription-status`.

## UI Outline
### Marketing
- `/` home hero + feature highlights + pricing table
- `/pricing` pricing-focused page with checkout buttons
- `/waitlist` waitlist form

### App
- `/app` writing workspace with two panes:
  - editor pane (main)
  - AI chat + suggestion review pane (right)

## Acceptance Criteria
- App builds successfully (`npm run build`).
- Typecheck passes (`npm run typecheck`).
- Lint passes (`npm run lint`).
- User can request AI suggestion on selected text and approve/reject.
- Pricing CTA can create Stripe checkout sessions when keys are configured.
- Admin allowlisted email reports premium entitlement without requiring payment.

## Environment Variables
See `.env.example` for required keys:
- OpenRouter (`OPENROUTER_API_KEY`, model names)
- Stripe (`STRIPE_SECRET_KEY`, price IDs, webhook secret)
- DB (`DATABASE_URL`)
- Dev bypass (`ADMIN_PREMIUM_EMAILS`)

## Next Phases
1. Add Supabase auth/session integration for real user identity.
2. Replace in-memory API state with full Prisma-backed persistence.
3. Add Google Docs OAuth import/export/manual sync actions.
4. Add collaboration interface adapters for future realtime mode.
