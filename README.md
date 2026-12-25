# Bechedaw Client — Next.js Frontend

Frontend of the Bechedaw community buy-and-sell marketplace. Built with **Next.js 16** (App Router), **React 19**, **Tailwind CSS v4**, and **shadcn/ui**. JavaScript only (no TypeScript).

Serves on `http://localhost:3000`. Consumes the Express + BetterAuth API at `http://localhost:5000` (configurable via `NEXT_PUBLIC_API_URL`).

## Tech Stack

- Next.js 16 (App Router, JavaScript)
- React 19, React DOM
- Tailwind CSS v4, `@tailwindcss/postcss`
- shadcn/ui (radix-ui primitives), `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css`
- `lucide-react`, `motion`, `next-themes`, `sonner`
- `react-hook-form`, `zod` v4, `@hookform/resolvers`
- `better-auth` (client session helpers)
- `@icons-pack/react-simple-icons`, `cn`

## Project Structure

```
client/
├── src/
│   ├── app/          # Next.js App Router pages (route handlers + UI)
│   ├── components/   # UI components (ui/, auth/, dashboard, listings, etc.)
│   └── lib/          # apiFetch, getCurrentUser, cn, schemas helpers
├── tests/            # Node test runner tests (node --test tests/*.test.mjs)
├── .env.local        # Frontend env (gitignored; copy from .env.example)
├── .env.example      # Example env variables
├── next.config.mjs   # Next.js config (agentRules/experimental.agentUpgrade off)
├── components.json   # shadcn/ui config (tsx: false, new-york style)
├── jsconfig.json     # Path alias @/* -> ./src/*
├── postcss.config.mjs# Tailwind CSS v4 PostCSS plugin
├── package.json
└── README.md
```

## Environment Variables

Copy `client/.env.example` → `client/.env.local` and fill in real values:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_CURRENCY=USD
```

- `NEXT_PUBLIC_API_URL` — Origin of the backend API (must match `server/.env` `CORS_ORIGIN`/`CLIENT_URL`/`BETTER_AUTH_URL` alignment).
- `NEXT_PUBLIC_CURRENCY` — Currency code (e.g. `USD`); must align with `STRIPE_CURRENCY` on the server.

## Scripts

Run from `client/`:

| Script | Command | Purpose |
|---|---|---|
| `dev` | `next dev` | Start Next.js dev server (port 3000) |
| `build` | `next build` | Production build (verifies UI/imports compile cleanly) |
| `start` | `next start` | Start Next.js production server |
| `test` | `node --test tests/*.test.mjs` | Run Node test runner (helper/API-mock tests; no React rendering or E2E) |

## Getting Started

```bash
cd client
npm install
# copy env
cp .env.example .env.local
# fill in .env.local values
npm run dev
```

Open `http://localhost:3000`.

Make sure the server is running (`cd server && npm run dev`) on `http://localhost:5000` before testing API-driven features.

## Key Features

- Browse and search approved/sold listings with category, price, condition, and location filters
- Wishlist (save/remove listings) — buyer only
- Place orders with shipping address; server-calculated prices + Stripe Checkout
- Order history and details; cancel unpaid checkouts
- Submit reviews (1–5 rating) on delivered, paid orders
- Apply to become a seller; view current application status
- AI shopping assistant (Gemini-backed, server-side)
- Contact form (SMTP-backed)
- Navbar live search (Ctrl/Cmd+K or `/`)
- Dark/light theme toggle
- Role-based UI rendering (buyer / seller / admin) — authorization always enforced on the server

## Authentication

All API requests go through `apiFetch` (`src/lib/api.js`) with `credentials: "include"` to `NEXT_PUBLIC_API_URL`. Session is managed via `SessionProvider` (`components/auth/session-provider.jsx`), which refreshes the session on mount only. `getCurrentUser()` (`src/lib/auth.js`) merges BetterAuth's `/api/auth/get-session` user with `/api/me` (provides `sellerStatus` and DB profile fields).

`RoleGuard` (`components/auth/role-guard.jsx`) controls UI rendering/redirects only — authorization is always enforced on the server.

## Testing

```bash
cd client
npm test
```

27 helper/API-mock tests run with the Node test runner (`node --test tests/*.test.mjs`). No React rendering or browser E2E tests.

## Notes

- JavaScript only: `components.json` sets `"tsx": false`; write `.js`/`.jsx`.
- Path alias `@/*` maps to `./src/*` (`jsconfig.json`).
- BetterAuth and Stripe consume raw bodies on the server; the client sends standard JSON bodies.
- `lint`/`typecheck` scripts do not exist. Prefer `npm run build` and `npm test` to verify changes.