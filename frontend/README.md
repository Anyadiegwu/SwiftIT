# SwiftIT frontend

Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, Biome.

## Setup

```
pnpm install
cp .env.example .env.local
pnpm exec playwright install chromium
pnpm dev
```

`BACKEND_URL` points the `/api/*` rewrite at the FastAPI server
(default `http://localhost:8000`).

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build` | Production build |
| `pnpm lint` | Biome lint and format check |
| `pnpm format` | Apply Biome formatting |
| `pnpm typecheck` | Generate route types and run `tsc` |
| `pnpm test:e2e` | Playwright tests (desktop and mobile projects) |

## Structure

```
app/
  (auth)/sign-in, sign-up      Auth screens
  (onboarding)/onboarding      Four-step profile wizard
  (workspace)/chat, profile    Chat with sidebar, edit profile
  icon.svg, apple-icon.png, favicon.ico
components/                    brand, ui, auth, onboarding, profile, chat, workspace
lib/api                        Typed fetch client with cookie refresh
lib/queries                    TanStack Query hooks
lib/schemas                    Zod schemas shared by forms
e2e/                           Playwright specs with a mocked API
proxy.ts                       Redirects based on the session cookies
```

The Playwright specs mock `/api/v1/*`, so they run without the backend.
