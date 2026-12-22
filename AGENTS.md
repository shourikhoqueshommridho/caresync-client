<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Repo-specific notes (verified)

- Scripts: `npm run dev`, `npm run build`, `npm start`, `npm run lint`. There is no `test` or `typecheck` script; `next build` is the only project-wide type check, so do not assume `npm test` works.
- Tailwind 4 is wired through `@tailwindcss/turbopack` in the `turbopack.rules` block of `next.config.ts`, not a PostCSS config. Keep the other non-default flags there (`cacheComponents`, `partialPrefetching`, `reactCompiler`, `experimental.cpus: 1`, `turbopackPluginRuntimeStrategy: "workerThreads"`, `devIndicators: false`) unless intentionally changing behavior.
- Import alias `@/*` maps to `src/*` (tsconfig). App Router entry is `src/app/`, shared UI in `src/components/`, API and auth helpers in `src/lib/`.
- `.env` keys are `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_APP_URL`. `API_BASE_URL` defaults to `http://localhost:5000` (`src/lib/auth.ts`); auth requests use `credentials: "include"` (cookies) and only `/api/auth/me` sends a `Bearer` token.
- Booking is deliberately NOT wired to the backend: `src/lib/booking.ts` is a demo stub that returns `backend_pending`. Do not change it to fake a successful booking, reservation, or payment. Real slots/appointments belong to the sibling server.
- `reference/*.png` are the design references for the matching pages; use them for UI parity rather than inventing layouts.
- Backend is a separate project at `../caresync-server` (Express 5 + Mongoose 9, its own `package.json`, no `.git` of its own). Scripts there: `dev` (tsx watch), `build` (tsc), `start` (node dist/server.js), `typecheck` (tsc --noEmit). It requires a local `.env` with JWT/COOKIE secrets and `MONGODB_URI`.
- No test suite, CI workflow, `opencode.json`, or other instruction files exist in this repo.
