# Repository Guidelines

## Project Structure & Module Organization
- `src/app`: Next.js App Router pages and API routes (`route.ts`), including phone, hangouts, scenes, and debug endpoints.
- `src/lib`: Core server logic (participants, proactive texting, memory, AI integration, auth/user helpers).
- `prisma`: Database schema, migrations, and seed (`schema.prisma`, `migrations/`, `seed.ts`).
- `scripts`: Utility scripts (env switching, one-time backfills).
- `public`: Static assets.
- `proof_of_concept.md`: Human-facing product/features log.
- `ARCHITECTURE.md`: System architecture overview (current and planned).
- `plans.md`: Supplemental planning notes.
- `process.MD`: Technical conversion roadmap and coding-session log.

## Phase Workflow (Required, New Track)
- Phase numbering for this conversion restarts at `Phase 1`.
- Treat `conversion_process.md` as the repository’s active implementation log.
- For any non-debug implementation, add/update a session entry in `process.MD` using the current phase title.
- Include: objective, files/routes touched, schema/migration notes, validation commands, and acceptance mapping.
- Exception: debugging-only work (temporary logs, debug endpoints, local diagnostics) does not require a phase log entry unless it changes production behavior.
- Keep `proof_of_concept.md` current for human-readable feature intent and gameplay vision.


## Build, Test, and Development Commands
- `npm run dev`: Start local Next.js dev server.
- `npm run dev:win` / `npm run dev:wsl`: Set env and run dev server for the target shell.
- `npm run build`: Production build.
- `npm run start`: Run built app.
- `npm run lint`: Run ESLint.
- `npx tsc --noEmit`: Type-check only.
- `npm run prisma:generate`: Regenerate Prisma client after schema changes.
- `npm run db:migrate` (or `:win` / `:wsl` variants): Apply Prisma migrations.
- `npm run db:seed`: Seed database.
- `npm run db:backfill:containers`: Run idempotent container backfill script.

## Prisma Migration Procedure (Required)
- Never edit an already-applied migration folder. If a migration needs a fix, create a new forward migration.
- Always give migrations explicit names: `npm run db:migrate -- --name <clear_snake_case_name>`.
- Treat `npm run db:migrate` (`prisma migrate dev`) as a development migration workflow.
- For remote/shared rollout, prefer `npm run db:deploy` (`prisma migrate deploy`) after migrations are already committed.
- Keep `prisma/schema.prisma` and its generated migration folder in the same commit.
- If Prisma prompts unexpectedly for a migration name, inspect the generated SQL before continuing; it indicates schema/migration drift that should be documented.

## Coding Style & Naming Conventions
- Language: TypeScript, React 19, Next.js App Router.
- Use 2-space indentation, semicolons, and explicit typing on shared helpers.
- Route files follow Next convention: `src/app/api/<segment>/route.ts`.
- Keep server/domain helpers in `src/lib` using `camelCase` exports (`ensureThreadContainer`, `inviteNpcToScene`).
- Prisma models/enums use `PascalCase`; DB fields use `camelCase`.

## Testing Guidelines
- No dedicated unit test suite is currently enforced.
- Required checks before PR: `npm run lint` and `npx tsc --noEmit`.
- For data model changes, run migration + generate and validate key flows manually:
  - DM send/load
  - hangout start/pause/resume/end
  - proactive message insertion
- Use debug APIs under `src/app/api/debug/*` for manual verification.

## Commit & Pull Request Guidelines
- Follow existing history style: short, imperative, phase-scoped messages (e.g., `Phase 1: rebase conversion docs`).
- Keep commits focused (schema/migration, API behavior, UI changes separated when practical).
- PRs should include:
  - what changed and why
  - migration/backfill steps (if any)
  - manual test checklist and results
  - screenshots only for UI-visible changes

## Security & Configuration Tips
- Never commit secrets; use `.env`, `.env.win`, `.env.wsl`.
- Preserve user scoping (`userId`) in all queries and mutations.
- Prefer safe, idempotent migrations/backfills and document rollout order in `README.md`.
