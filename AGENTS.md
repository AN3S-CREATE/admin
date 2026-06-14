# AGENTS.md

## Cursor Cloud specific instructions

### Services
This repo is a single product: a **Next.js 15 (App Router, React 19, Turbopack)** web dashboard
("Veralogix Smart Mining"). There is no separate backend server in this repo — data is backed by
**Firebase** (Auth + Firestore) and AI features run via **Genkit + Google Gemini** server actions.

| Task | Command | Notes |
| :-- | :-- | :-- |
| Run app (dev) | `npm run dev` | Next.js dev server on `http://localhost:3000` (Turbopack). |
| Type check | `npm run typecheck` | `tsc --noEmit`. Passes clean. Use this as the static check. |
| Build (prod) | `npm run build` | `next build`. `next.config.ts` ignores TS/ESLint errors during build. |
| Genkit AI dev UI (optional) | `npm run genkit:dev` | Needs a Gemini key (see below). |

### Non-obvious caveats
- **`npm run lint` is interactive and not configured.** There is no ESLint config, so `next lint`
  prompts ("How would you like to configure ESLint?") and blocks. CI (`.github/workflows/nextjs.yml`)
  does not lint — it only runs `next build`. Use `npm run typecheck` for static checking.
- **Use `npm install`, not `npm ci`.** The committed `package-lock.json` is out of sync with
  `package.json` (e.g. `playwright`/`typescript` ranges differ), so `npm ci` fails. `npm install`
  resolves it (and will show local-only lockfile churn — do not commit that churn).

- **Demo/guest login** requires `NEXT_PUBLIC_DEMO_MODE=true` in the dev server's env. With it set,
  the login page shows a "Continue as Guest" button (Firebase anonymous auth). Without it, only the
  email/password form is shown.

- **The bundled Firebase project is decommissioned.** `src/firebase/config.ts` hardcodes project
  `studio-9149615369-40f80`, whose web API key now returns `auth/api-key-not-valid`. As a result,
  **login and all Firestore reads/writes fail** until a valid Firebase web config (active project
  with Email/Password + Anonymous auth and Firestore enabled) is provided. The config is hardcoded,
  so swapping it in requires editing `src/firebase/config.ts`.
  - The dashboard is still directly reachable without auth (`/dashboard`, `/dashboard/alerts`, etc.) —
    the dashboard layout has no auth gate. Firestore-backed widgets will be empty/errored, but pages
    render and non-Firestore features still work.

- **AI/Genkit features need a Gemini key under a specific name.** The `googleAI()` plugin in
  `src/ai/genkit.ts` reads `GEMINI_API_KEY` (or `GOOGLE_API_KEY`). In this environment the available
  secret is named `GEMINI_AI_API_KEY` / `GOOGLE_AI_STUDIO_API_KEY`, so export the expected name before
  running, e.g. `export GEMINI_API_KEY="$GEMINI_AI_API_KEY"`.

- **Pre-existing bug blocking AI flows:** `src/ai/genkit.ts` registers the `googleAI()` plugin but sets
  **no default model**, and the prompts don't specify one. So every AI flow fails with
  `INVALID_ARGUMENT: Must supply a model to generate() calls`. Adding a default model
  (e.g. `model: 'googleai/gemini-2.5-flash'` in the `genkit({...})` call) makes the AI features work
  (verified end-to-end with the Alerts "Generate with AI" flow). This is an app code fix, not env setup.
