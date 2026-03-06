# Conversion Process Log

## Phase 1 — PenPal Greenfield MVP Foundation
- Objective: Implement initial PenPal MVP stack and core user flows.
- Completed:
  - Next.js + TypeScript project bootstrap.
  - Marketing pages, pricing, waitlist, and theme toggle.
  - TipTap writing workspace with AI chat and suggestion approval flow.
  - OpenRouter API route scaffolding for chat/complete/suggestions.
  - Stripe checkout/portal/webhook endpoints.
  - Admin-email premium override path for free developer testing.
  - Prisma schema and client generation.
- Validation:
  - `npm run lint`
  - `npm run typecheck`
  - `npm run build`

## Phase 2 — Docs-Style Formatting and Persistence
- Objective: Implement Google-Docs-like formatting controls in the TipTap editor and persist formatted content.
- Completed:
  - Added docs-style toolbar with heading/font family/font size/line spacing controls.
  - Added inline style controls (bold/italic/underline/text color/highlight).
  - Added alignment, lists, quote, link, indent/outdent, undo/redo controls.
  - Added custom TipTap extensions for font size, line height, and paragraph indentation.
  - Added document CRUD API routes (`/api/documents`, `/api/documents/[id]`).
  - Added document persistence service with Prisma-first + in-memory fallback.
  - Wired workspace autosave/load using TipTap JSON as canonical format.
- Validation:
  - `npm run lint`
  - `npm run typecheck`
  - `npm run build`

## Phase 3 — Google Docs Mode
- Objective: Provide a second tab that integrates Google Docs selection/sync while keeping editing in Google Docs native UI.
- Completed:
  - Added `/google-docs` route and dedicated workspace UI.
  - Added Google Identity + Picker client flow for connect and document selection.
  - Added `Open in Google Docs` action (new tab/window).
  - Added snapshot sync endpoint (`/api/google-docs/snapshot`) backed by Docs API.
  - Added document text extraction utility for AI context generation.
  - Wired AI sidecar in Google mode to use synced snapshot text.
  - Added manual pasted-selection helper and copy-suggestion flow for applying rewrites in Google Docs.
- Validation:
  - `npm run lint`
  - `npm run typecheck`
  - `npm run build`
