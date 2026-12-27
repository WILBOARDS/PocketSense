# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Pocket Sense: a phone-first spending app for students, in English and Indonesian. It runs fully on-device. Accounts, phone ↔ PC sync and "Ask" (AI answers about the user's own spending) are optional and use Supabase.

- `app/`: React + TypeScript + Vite PWA.
- `supabase/`: Postgres migrations and Deno Edge Functions.
- `design/`: the Claude Design handoff the app is built from. `design/project/Pocket Sense V1.dc.html` is the current design (the file without "V1" is history); `design/project/github.md` maps its screens to source files. Read `design/HANDOFF.md` before doing design-driven work.

`app/README.md` has a file-by-file table and the list of intentional differences from the design. Check that list before "fixing" something that looks unlike the prototype.

## Commands

All run from `app/`:

```bash
npm ci
npm run dev        # http://localhost:5173
npm test           # vitest, all tests
npm run typecheck  # tsc -b
npm run build      # typecheck + production build into dist/
npm run preview    # serve the build (the service worker only runs in production)
```

One test file, or one test by name:

```bash
npx vitest run src/lib/sync.test.ts
npx vitest run src/lib/sync.test.ts -t merge
```

There is no linter. TypeScript `strict` with `noUnusedLocals` and `noUnusedParameters` is the static check.

Accounts need `app/.env.local` (copy `app/.env.example`). Without it `lib/supabase.ts` exports `null` and every account feature is hidden, so check both modes when touching that path.

## Releasing

- CI (`.github/workflows/ci.yml`) runs tests and build on pull requests.
- **Every push to `main` publishes to GitHub Pages**, under `/PocketSense/` (`BASE_PATH`). Build asset URLs from `import.meta.env.BASE_URL`, never from `/`.
- The workflow does not deploy Supabase. A change that needs a new database function or Edge Function behavior must have the migration applied and the functions redeployed **before** it merges to `main`.
- Add a new migration file; never edit an applied one. The live project records different migration version numbers from the file names, so apply through the Supabase connector (`npx supabase db push` would try to re-apply old ones).
- The setup and status docs are dated snapshots. Check the live project before relying on what they say is applied or deployed.

## Architecture

**State.** `lib/store.tsx` holds one `Data` object (`lib/types.ts`), saved to `localStorage`. All changes go through its `actions`. Each local change increments `edits`, which the sync code watches; `replace()` (data arriving from the account) deliberately does not.

**Changing the shape of `Data`** touches several places: `types.ts`, `emptyData()`, `migrate.ts` (fill in older saved data), `isValidData()` and `merge()` in `lib/sync.ts`. `storage.ts` never deletes data it can't read, and the store never writes while in the error state.

**Sync.** The account keeps one JSON copy with a revision number, written through the `push_data` database function. On a conflict the app merges and retries. `merge()` is a union by id that relies on **items never being deleted**; adding deletion means redesigning the merge. For settings, goal and rules, the sending device wins. `lib/account.ts` orchestrates all of this; `lib/sync.ts` is the pure, tested half.

**UI.** No router. `App.tsx` switches on the `Screen` union in `ui.ts`; a new screen may also belong in its `TABS`, `ACCOUNT_SCREENS`, `RETURNS` or wide-layout lists. There are three layouts by window width (`layout.ts`): phone under 600px, half 600–1023px, full from 1024px. Check UI changes in all three.

**Language and currency** are module-level values that `App` sets during render, not React state. Write strings in place as `tr('English', 'Indonesia')`, and call `tr` and the money formatters at render time, never at module top level. Switching currency changes the symbol only, never the amounts.

**Code shared with the server.** Pure modules in `supabase/functions/_shared/` (no `Deno`, no `npm:` imports) are imported by tests in `app/src/lib/`, which is how server logic gets tested in CI. Keep new testable server logic that way. Function `index.ts` files and `_shared/util.ts` are neither tested nor typechecked by CI.

## Rules that must stay true

- **Age.** Under 18 is decided from the full date of birth and today's date in Jakarta. The rule exists in `app/src/lib/age.ts`, `supabase/functions/_shared/age.ts` and `public.is_minor()` in the database; change all three together. Accounts start at 13.
- **Under-18s.** No app data reaches the server until a parent approves by email. Ask is 18+ regardless of approval.
- **Ask.** Only a summary of the last 4 weeks goes out (`lib/ask.ts`), never email or date of birth. "Left this week" and "After buying" are computed by the app, not the AI. The guardrails are in `_shared/ask-rules.ts`; chat history is sent as user text, never as assistant turns, because a client can forge it.
- **Logs** must not contain AI answers, spending data or email addresses.
- **Secrets** (AI, Brevo, service role) live only in Supabase Edge Function secrets. Anything in a `VITE_` variable ships in the public JavaScript.
- **Privacy text** (`PrivacyText` in `screens/Account.tsx`) names the providers that receive data. Update it when what is sent, or who receives it, changes.

Open legal questions about minors and AI are tracked in `docs/notes/legal-minors-and-ai.md`; setup steps are in `docs/ACCOUNTS-SETUP.md`.
