# AGENTS.md

Guidance for AI coding agents working in the Bechedaw repository.

## Repository Overview

Bechedaw is a community buy-and-sell marketplace monorepo with two independent apps:
- `client/` — Next.js 16 (App Router, **JavaScript only — no TypeScript**), Tailwind CSS v4, shadcn/ui, `react-hook-form` + `zod`, `motion`, `lucide-react`, `sonner`, `next-themes`.
- `server/` — Express 5 (ES modules, `"type": "module"`), Mongoose 9, BetterAuth (`better-auth`) with MongoDB adapter + JWT plugin, Zod 4.

No shared workspace package; each app owns its `package.json`, `node_modules`, and lockfile.

## Environment Setup

- `server/.env` and `client/.env.local` are **gitignored**. Copy from `server/.env.example` and `client/.env.example` and set real values.
- Required server env vars (`server/src/config/env.js`): `MONGODB_URI`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`. `env.js` throws if `MONGODB_URI` contains unsubstituted `${...}` placeholders (`dotenv` does not expand variables) and ignores invalid `PORT`.
- The camelCase export is `env.imgbbApiKey`; do not read `env.IMGBB_API_KEY`.
- Keep `NEXT_PUBLIC_API_URL`, `CLIENT_URL`, `CORS_ORIGIN`, and `BETTER_AUTH_URL` aligned across `client/.env.local` and `server/.env` so CORS and BetterAuth `trustedOrigins` / cookies work.
- `NEXT_PUBLIC_CURRENCY` (client) must align with `STRIPE_CURRENCY` (server).

## Common Commands

Run commands inside `client/` or `server/` respectively:

### Server (`server/`)
- `npm run dev` — Start Express API with `node --watch src/server.js` (default port `5000`).
- `npm start` — Start Express API (`node src/server.js`).
- `npm run seed:admin` — Seed the single platform admin via BetterAuth (`ADMIN_NAME`/`ADMIN_EMAIL`/`ADMIN_PASSWORD` in `.env` or shell). Idempotent; refuses to promote an existing non-admin email. Public sign-up never grants `admin`.
- `npm test` — Run Node test runner (`node --test tests/*.test.mjs`) using `mongodb-memory-server` (no external MongoDB required). All tests boot the real app via `createApp(auth)`.

### Client (`client/`)
- `npm run dev` — Start Next.js dev server (default port `3000`).
- `npm run build` — Production build check (verify UI/import changes compile cleanly; 23 routes).
- `npm start` — Start Next.js production server.
- `npm test` — Run Node test runner (`node --test tests/*.test.mjs`).

Verification: `lint`/`typecheck` scripts do not exist. Prefer `npm run build` (client) and `npm test` (both) before committing.

## Architecture & Key Conventions

### Backend (`server/src/`)
- **Entry & App Factory**: `server.js` connects MongoDB (`config/db.js`), backfills legacy pending seller applications, seeds default categories, creates BetterAuth (`config/betterAuth.js`), builds Express via `createApp(auth)` (`app.js`), and handles graceful shutdown. `createApp` is injectable (order/review/wishlist/assistant service overrides) so tests boot the real app against `mongodb-memory-server`.
- **Middleware Ordering (`app.js`)**: `trust proxy` → `corsMiddleware` → `mountAuthRoutes(app, auth)` (BetterAuth raw handler at `/api/auth`) → `express.raw()` for `/api/payments/webhook` → `express.json({ limit: "8mb" })` + `express.urlencoded()` → `/api` router → `notFound` → `errorHandler`. BetterAuth and Stripe consume raw bodies, so they mount **before** `express.json()`.
- **Routes (`routes/index.js`)**: Mounted under `/api`. Auth at `/api/auth/*`; plus `/api/health`, `/api/me`, `/api/admin`, `/api/categories`, `/api/listings`, `/api/seller/listings`, `/api/buyer`, `/api/seller/orders`, `/api/payments/webhook`, `/api/assistant/query`.
- **Validation (`middlewares/validate.middleware.js`)**: Use `validateBody(schema)`, `validateQuery(schema)`, `validateParams(schema)` with Zod schemas from `utils/schemas.js`. Validated values attach to `req.validated`, `req.validatedQuery`, `req.validatedParams`.
- **Async & Errors**: Wrap async controllers with `asyncHandler(...)` and throw `new HttpError(status, message)`.

### BetterAuth + Mongoose User Store (Critical)
- BetterAuth owns `users`, `sessions`, `accounts`, `verifications`, `jwks` and generates **string** `_id` values (`new ObjectId().toString()`). The Mongoose `User` model shares the `users` collection (`profileImage` maps to `image`).
- **String-ID gotcha**: Mongoose `.findById()` / `.populate("sellerId")` can fail or return `null` on string `_id`s. Look up users via the native driver: `User.collection.findOne({ _id: id })` / `User.collection.find(...)` (see `services/auth.service.js`, `services/listing.service.js`).
- **Server-Derived Roles**: `role`, `sellerStatus`, `isBanned` are `input: false` in BetterAuth. Sign-up derives `role` in `databaseHooks.user.create.before` (`accountType === "sell"` → `role: "seller"`, `sellerStatus: "pending"`; otherwise `role: "buyer"`). Password complexity (min 6 chars, upper + lower) is enforced in the password hash hook.
- **Legacy `"user"` role**: Accounts created before the role rename keep `role: "user"`; `requireRole("buyer")` treats legacy `"user"` as buyer, but they cannot access seller/admin APIs unless approved.
- **RBAC Middlewares (`middlewares/auth.middleware.js`)**: `requireAuth(auth)` accepts a BetterAuth session cookie or `Authorization: Bearer <jwt>` (verified via `auth.api.verifyJWT()`), loads the user from MongoDB, and blocks `isBanned` accounts. Use `requireRole(...roles)`, `requireBuyer`, `requireAdmin`, `requireApprovedSeller` after `requireAuth(auth)`.

### Frontend (`client/src/`)
- **JavaScript & Path Alias**: Write `.js`/`.jsx` (no TypeScript; `components.json` `"tsx": false`). Use the `@/*` path alias configured in `jsconfig.json` (`./src/*`).
- **UI Components (`components/ui/`)**: shadcn/ui (`new-york` style) with Tailwind CSS v4 (`app/globals.css`, `@import "tw-animate-css"`, `@custom-variant dark`). Helper `cn()` is in `src/lib/utils.js`.
- **API & Auth (`src/lib/api.js`, `src/lib/auth.js`)**: All API requests go through `apiFetch` (`credentials: "include"` to `NEXT_PUBLIC_API_URL`, defaults to `http://localhost:5000`, surfaces `ApiError`). `getCurrentUser()` merges BetterAuth's `/api/auth/get-session` user with `/api/me` (provides `sellerStatus` and DB profile fields). Read `id` from `/api/auth/get-session` and `sellerStatus` from `/api/me`; if the backend shape changes, update `src/lib/auth.js`.
- **Client Guards**: `SessionProvider` (`components/auth/session-provider.jsx`) refreshes session **on mount only** (not on focus/visibility). `RoleGuard` (`components/auth/role-guard.jsx`) only controls UI rendering/redirects — authorization is always enforced on the server.

## Database Models

Models in `server/src/models/` (`User`, `Category`, `Listing`, `Order`, `Payment`, `Review`, `SellerApplication`) are exported from `server/src/models/index.js`. 7 Mongoose collections; BetterAuth owns `accounts`, `sessions`, `verifications`, `jwks` in addition.

## Testing

- Backend: `cd server && npm test` (94 tests, `mongodb-memory-server`, Stripe/ImgBB/Gemini/SMTP stubbed).
- Client: `cd client && npm test` (27 helper/API-mock tests; no React rendering or browser E2E).
- Client build: `cd client && npm run build` (passes; `next.config.mjs` sets `agentRules: false` and `experimental.agentUpgrade: false`).
