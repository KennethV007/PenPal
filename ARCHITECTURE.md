# PenPal Architecture

## High-Level Components
- Next.js App Router frontend for marketing + app workspace.
- TipTap editor for rich text document authoring.
- AI side panel backed by OpenRouter server routes.
- Suggestion pipeline that returns approval-gated edits.
- Stripe billing endpoints + webhook lifecycle handling.
- Supabase/Prisma intended as persistence/auth foundation.

## Data Flow
1. User writes in editor (client state with autosave hooks).
2. Chat requests are sent to `/api/ai/chat` with optional selected text context.
3. Suggestion requests go to `/api/ai/suggestions`, returning structured operations.
4. User accepts/rejects suggestion group through apply/reject endpoints.
5. Billing flows create checkout sessions and update entitlements via webhook events.

## Security Boundaries
- OpenRouter and Stripe secrets remain server-side.
- Billing and entitlement checks are server-authoritative.
- Admin free-access is constrained to configured allowlisted emails.

## Future Realtime Collaboration
- Current architecture is single-user.
- Keep document operation interfaces deterministic to support future CRDT sync adapters.
