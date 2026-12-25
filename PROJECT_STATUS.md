# Project Status

Last updated: 2026-12-23 — Phase 10 completed; full project audit addendum appended below (see `PROJECT_MASTER_DOCUMENTATION.md`).

## Completed

### Phase 1 — Inspection
- Workspace was empty (greenfield). No prior code or config to preserve.

### Phase 2 — Setup
**Client (`client/`)**
- Next.js 16 App Router, JavaScript (no TypeScript), Tailwind CSS v4, shadcn/ui-compatible theme (`components.json`, `cn()` util, CSS variables), Motion.
- Minimal pages/layout, centralized API config (`src/lib/api.js`), `jsconfig.json` path alias.

**Server (`server/`)**
- Express 5 (ES Modules), Mongoose 9, CORS, dotenv.
- Modular structure: `config/`, `models/`, `controllers/`, `routes/`, `middlewares/`, `services/`, `utils/`.
- BetterAuth configured with MongoDB adapter (role field declared); **auth flow not implemented yet**.
- Health route, centralized error/not-found handlers.

**Config**
- `.env` / `.env.example` for both apps, CORS origins, API base URL, root `.gitignore`.

**Verification**
- Server booted against a temporary in-memory MongoDB: `/api/health` → 200, `/api/auth/get-session` → 200. Temporary tooling removed.
- Client dev server: `GET /` → 200, rendered successfully.

### Phase 3 — Database Models
- Created 7 Mongoose models in `server/src/models/` (one per file) + `index.js` barrel: `User`, `Category`, `Listing`, `Order`, `Payment`, `Review`, `SellerApplication`.
- Exact PDF fields/enums/collection names; ObjectId refs; timestamps per spec; unique indexes (`user.email`, `category.name`, `payment.orderId`, `payment.transactionId`, `review.orderId`); defaults; password/rating validation.
- Validated: imports, collections, enums, refs, unique indexes, required fields, validation rules. No controllers/routes added.

### Phase 4 — Authentication & Authorization
- BetterAuth remains in Express and now shares the `users` collection with the Mongoose `User` model (`user.modelName: "users"`, `image -> profileImage`).
- Registration/login/logout/session handled by BetterAuth endpoints (`/api/auth/sign-up/email`, `/sign-in/email`, `/sign-out`, `/get-session`, `/token`).
- Server-derived role: `accountType: "sell"` → `role=seller`, `sellerStatus=pending`; all other sign-ups → `role=buyer` (updated from `user`). Client cannot set `role`, `sellerStatus`, or `isBanned` (BetterAuth `input: false` rejects them).
- Password rule (min 6, upper + lower) enforced via BetterAuth's password hash hook.
- JWT plugin enabled; `auth.api.verifyJWT()` verifies signature/issuer/audience via JWKS. Cookie sessions use `auth.api.getSession()`.
- `requireAuth` loads the user from MongoDB, blocks banned accounts; `requireRole` and `requireApprovedSeller` enforce RBAC. `GET /api/me` added.
- Tests: `npm test` → 9/9 passing (in-memory MongoDB), covering role injection, weak passwords, pending/approved sellers, RBAC, cookie + JWT auth, tampered JWT, banned accounts, logout.

### Phase 5 — Frontend Foundation & Auth UI
- Verified backend API behavior in isolation before coding: `sign-up/email`, `sign-in/email`, `sign-out`, `get-session` (`{session,user}` or `null`), `/token`, `GET /api/me` (`{user}` with `_id`/`sellerStatus`).
- Client API layer updated (`apiFetch` handles BetterAuth `message`/`code` errors), `src/lib/auth.js` wraps the verified endpoints and merges session + `/me`.
- Added `SessionProvider` (session on mount, focus/visibility refresh, login/register/logout actions), responsive `Navbar`, `RoleGuard`, minimal `Button`/`Input`/`Label` UI primitives.
- Pages: `/login`, `/register` (Buy/Sell selection, mirrored client validation, loading/error/success states), dashboard layout + role router, buyer/seller/admin dashboards (pending sellers see an approval notice).
- Authorization remains server-side; client role checks only control rendering/redirects.

### UI: shadcn/ui Migration
- Installed via `npx shadcn@latest add`: `button`, `input`, `label`, `card`, `dialog`, `dropdown-menu`, `sheet`, `avatar`, `badge`, `select`, `form`, `skeleton`, `sonner`, `radio-group` (all real files in `client/src/components/ui/`).
- Register page account type uses `RadioGroup` with card-style Buy/Sell options (replaced the earlier Select); verified selection works with no console errors.
- Fixed generated imports to use `@/lib/utils` instead of the stray `cn` package; removed the `cn` dependency. Installed `lucide-react`, `class-variance-authority`, `tw-animate-css` (CLI omitted them). Added `@import "tw-animate-css"` and `@custom-variant dark` to `globals.css`.
- Login/register forms now use shadcn `Form` (react-hook-form + zod) + `Card`, `Input`, `Select`, `Button`; toasts via Sonner; subtle `motion/react` fades.
- Navbar uses `Sheet` (mobile), `DropdownMenu` (account), `Avatar`, `Badge`, `Button`, Lucide icons. Dashboards/home use `Card`, `Badge`, `Button`, `Dialog`; loading uses `Skeleton`.
- Verified: `npm run build` passes; browser check of `/login` and `/register` showed no console errors, 2 login inputs, 4 register inputs + Select, and mobile Sheet opens.

### Phase 6 — Marketplace Listings
- **Backend (`server/`)**:
  - Public APIs: `GET /api/categories` (active categories), `GET /api/listings` (search `q`, `categoryId`, `condition`, `location`, `minPrice`/`maxPrice`, `sort`, `page`/`limit`), `GET /api/listings/category/:id`, `GET /api/listings/:id` (approved listings only, increments `views`, enriched with category and seller names).
  - Seller APIs (`/api/seller/listings`, protected by `requireAuth` + `requireApprovedSeller`): list own listings (with optional `status` filter and pagination), create (forced `status: "pending"`, `sellerId` derived from `req.user._id`), get own listing, partial update (preserves untouched fields, validates active `categoryId`), delete own listing.
  - Startup seeds the default active marketplace categories when the database has no category records. Approved sellers can upload JPEG/PNG/GIF/WebP listing images through authenticated `POST /api/seller/images`; ImgBB credentials stay in `server/.env` and uploads are capped at 5 MB.
  - Validation & errors: Zod schemas (`utils/schemas.js`), `validateBody`/`validateQuery`/`validateParams` middleware, ObjectId validation, `asyncHandler`, and `HttpError`.
  - Tests: `npm test` → 16/16 passing (`auth.test.mjs` + `listings.test.mjs` using `mongodb-memory-server`), verifying approved-seller gating, pending listing invisibility, seller ownership isolation, ObjectId/category/payload validation, and partial PATCH preservation.
- **Frontend (`client/`)**:
  - Added `Textarea` UI primitive (`src/components/ui/textarea.jsx`) and listing API helpers (`src/lib/api.js`, `src/lib/listings.js`).
  - Built reusable components: `ListingCard`, `ListingGrid`, `ListingGridSkeleton`, `ListingStateCard`, `ListingPagination`, and `ListingForm` (React Hook Form + Zod + shadcn/ui + Sonner toasts).
  - Built/updated public pages: marketplace homepage (`/`), browse/filter/sort/paginate page (`/listings`), product details page (`/listings/[id]`), categories directory (`/categories`), category listings page (`/categories/[id]`), and updated `Navbar` links.
  - Built seller listing management dashboard (`/dashboard/seller`) for approved sellers (status filter, create/edit modal, delete confirmation modal, skeletons, empty/error states), preserving pending-seller approval gating.
  - Listing form supports direct ImgBB file uploads and image URL entry; the first uploaded image remains the cover photo.
  - Verified: `npm run build` passes cleanly across all 11 App Router routes.

### Phase 7 — Admin Management System
- **Backend (`server/`)**:
  - Admin router (`/api/admin/*`) already enforced `requireAuth` + `requireAdmin`; extended with category, seller-application and listing-moderation endpoints.
  - Categories: create/list/update/delete, `PATCH /categories/:id/status` for activate/deactivate, pagination + `isActive` filter, duplicate-name conflicts (409), and deletion blocked with 409 when any listing references the category.
  - Seller applications: paginated list with `status` filter, detail view, and `PATCH /applications/:id/review` (`approved`/`rejected` only). Reviews are atomic (pending → decision), reject duplicates/stale applicants (409), record `reviewedBy`/`reviewedAt`, and sync only the applicant's `sellerStatus` via the native collection (BetterAuth string IDs).
  - Listing moderation: paginated list by `status`, detail view (any status), and `PATCH /listings/:id/review` accepting only pending → approved/rejected. Public browse/details remain filtered to `status: "approved"`.
  - New Zod schemas in `utils/schemas.js`; controllers (`controllers/admin.controller.js`), service (`services/admin.service.js`), `asyncHandler`, `HttpError`, and existing validation middlewares reused. `listing.service.js` exports `enrichListings` for reuse by admin moderation.
  - Tests: `npm test` → 31/31 passing, including `admin-management.test.mjs` (10 tests) covering anonymous/buyer/seller rejection, category CRUD + reference guard, application approval/rejection + reviewer metadata + duplicate/stale reviews, listing transitions, and public visibility.
- **Frontend (`client/`)**:
  - Replaced placeholder admin page with three responsive sections: Categories, Seller Applications, Listing Approvals.
  - Added `src/lib/admin.js` API helpers, `src/lib/api.js` admin endpoints, and shared admin components (`admin-shared.jsx`, `category-manager.jsx`, `application-manager.jsx`, `moderation-manager.jsx`).
  - shadcn/ui only (Card, Badge, Button, Dialog, Form, Input, Select, Textarea, Skeleton, Sonner); loading skeletons, error/retry, empty states, confirmation dialogs, status filters, pagination and toasts. Client role guard still restricts the page to admins; server RBAC unchanged.
  - Verified: `npm run build` passes cleanly; client routing tests 6/6 pass.

### Phase 8 — Buyer Workflow, Orders & Payments
- **Backend (`server/`)**:
  - New protected router `/api/buyer` (`requireAuth` + `requireBuyer`): `GET /applications/current` returns the buyer's most recent application (or null), `POST /applications` submits a new one.
  - Direct seller registration validates business name, description and NID/document, then creates one pending `SellerApplication` from BetterAuth's user-create hook. Seller role and `sellerStatus: "pending"` remain server-derived; incomplete seller registration is rejected.
  - Buyer applications use the same pending-application uniqueness guard. The partial unique `userId` index protects pending applications across both registration paths and matches the deployed index definition; reviewed application history is retained.
  - On startup, pending seller accounts without an application record are backfilled once. Legacy records are labeled and expose unavailable document details for admin review.
  - `createSellerApplicationSchema` (Zod) validates the application fields; client-supplied `role`/`status`/`userId`/`reviewedBy` are stripped. Duplicate pending applications return 409.
  - `buyer.service.js` writes `userId` as an ObjectId (BetterAuth string IDs are valid 24-hex) and leaves the applicant's role/sellerStatus untouched while pending, so `requireApprovedSeller` keeps denying seller APIs.
  - `admin.service.js` review now supports both paths: sellers registered with `accountType: "sell"` and buyers who applied. Approval sets `role: "seller"` + `sellerStatus: "approved"`; rejection records `reviewedBy`/`reviewedAt` and leaves the role unchanged (buyers remain buyers). Duplicate/stale reviews still return 409.
  - Tests: backend `npm test` → 49/49 passing; buyer application tests cover anonymous/seller/admin rejection, validation + field injection, duplicate pending, no pending seller permissions, admin approval/rejection and re-application. Auth/admin tests verify direct seller registration creates exactly one pending application, legacy pending sellers are backfilled once, both paths appear in the admin queue, approval grants seller API access and rejection keeps it blocked.
- **Frontend (`client/`)**:
  - Seller registration now collects the application details that the backend records automatically. Buyer dashboard keeps the shadcn/ui "Become a Seller" panel (`components/buyer/seller-application.jsx`) for buyer accounts.
  - Shows application status, submitted/reviewed dates, pending/rejected/approved messaging, a validated submission form, loading skeleton, error/retry state and Sonner toasts. Rejected applicants may apply again; pending applicants cannot submit duplicates.
  - Verified: `npm run build` passes cleanly; client tests 8/8 pass, including buyer/seller registration payload coverage.
- **Orders and payments (`server/`, `client/`)**:
  - Buyers can purchase approved listings through Stripe Checkout. The server atomically reserves the listing, snapshots the current listing price and calculates the Checkout amount; client price and payment fields are ignored.
  - Buyers can list and inspect their orders. Approved sellers can inspect only their own listing orders and move paid orders from confirmed to shipped to delivered.
  - Stripe webhooks are received as raw request bytes and signature-verified before processing. Paid and expired events update a unique payment record and linked order idempotently; expired unpaid checkouts release their listing.
  - Client pages provide buyer order history/details, seller order management, listing checkout, and success/cancelled payment return states using shadcn/ui.
  - Added Stripe config to `server/.env.example` and documented webhook setup and order endpoints in `README.md`.
  - Verified: backend tests 42/42, client tests 6/6, and `npm run build` passes.

### Phase 9 — Reviews, Ratings & Wishlist
- **Backend (`server/`)**:
  - Buyers can submit one integer rating (1–5) for each paid, delivered order. Buyer ownership is checked, order metadata supplies reviewer/seller/listing IDs, and the unique review index prevents duplicate submissions.
  - `GET /api/listings/:id/reviews` returns recent listing reviews plus aggregate listing and seller ratings. Sold listing details remain available for reviewing completed purchases while sold items remain absent from marketplace browse results.
  - Buyer wishlist APIs add/remove approved listings and return saved listings. Writes use BetterAuth's native string-ID user collection and ObjectId listing references.
  - Added order-review, rating-summary and wishlist services/controllers, validation, and focused integration tests.
- **Frontend (`client/`)**:
  - Eligible delivered orders show a review form; reviewed orders show the submitted rating and comment.
  - Listing details show reviews and listing/seller averages and provide a wishlist toggle for buyers. The buyer dashboard displays saved listings and allows removal.
  - Verified: backend tests 46/46, client tests 6/6, and `npm run build` passes.

### Phase 10 — Admin User Management & Marketplace Analytics
- **Backend (`server/`)**:
  - Added admin user search/filter/pagination and safe user detail endpoints using BetterAuth's native string-ID `users` collection.
  - Added ban/unban status updates. Admins cannot ban themselves or change another admin's status; the existing auth middleware blocks banned accounts.
  - Reused the existing seller-list API with `status=approved` for the Approved Sellers section.
  - Added MongoDB aggregation for user/listing/order totals, successful paid revenue, and top-selling listings/sellers. Revenue requires both the Payment and linked Order to be paid.
  - Added RBAC, query/body validation and regression coverage for user access, self/admin protection, ban/unban, analytics totals and paid-only revenue.
- **Frontend (`client/`)**:
  - Added responsive User Management with search, role filters, pagination, user details, and ban/unban confirmation dialogs.
  - Reused seller management for the Approved Sellers view and added analytics cards and top-selling charts with existing shadcn/ui components.
  - Included loading, empty, retry/error states and API helper regression tests.
  - Verified: backend tests 59/59, client tests 20/20, and production build passes.

## Not Started
Phases 11–14.

## Phase 7 Notes
- The `Listing` schema has no admin review fields, so listing moderation stores only the status transition. Adding `reviewedBy`/`reviewedAt`/`rejectionReason` to listings would be a schema change and was intentionally deferred.
- Admin approval/rejection no longer touches unrelated user fields; only the applicant's `role`/`sellerStatus` are updated as part of a review.

## Phase 8 Notes
- The public "apply to sell" flow exists at `POST /api/buyer/applications`; direct Seller registration also creates a pending seller application.
- Duplicate-pending prevention uses the partial unique `userId` index for pending applications and keeps reviewed application history.
- Legacy accounts with `role: "user"` retain that stored value but receive buyer-only API access, matching dashboard routing. They still cannot access seller or admin APIs; approval promotes an applicant to seller.

## Notes
- Server now connects to the configured MongoDB Atlas cluster; `/api/health` and `/api/auth/get-session` both return 200.
- Fixed connection-string issues: literal `${DB_NAME}` / `${DB_PASSWORD}` placeholders (dotenv does not expand them) were replaced with real, URL-encoded values. `env.js` now rejects unsubstituted placeholders and ignores invalid `PORT` values.
- `.env` files contain local-only development values; use `.env.example` as the template.
- **Assignment discrepancy:** PDF states 8 MongoDB collections but defines only 7 schemas (numbered 1–6 and 8; collection #7 is absent). No model was invented for it.
- BetterAuth requires its own `accounts`, `sessions`, `verifications`, and `jwks` collections in addition to the assignment's business collections.
- BetterAuth writes string IDs to `users._id`; the auth service queries the native collection accordingly. Any future admin seeding must go through BetterAuth to keep ID types consistent.
- Client reads `id` from `/api/auth/get-session` and `sellerStatus` from `/api/me`; if the backend response shape changes, `src/lib/auth.js` must be updated.
- Production must set `NEXT_PUBLIC_API_URL`, `CLIENT_URL`, `CORS_ORIGIN`, and `BETTER_AUTH_URL` to matching real origins so cookies/auth origin checks work.

## Audit Addendum (2026-12-23)

Full evidence, chronological commit history (23 commits, `8b2c3a6` → `67888d3`), feature inventory, security audit, testing report, deployment status, and prioritized remaining work are in `PROJECT_MASTER_DOCUMENTATION.md`. Endpoint and database references are in `API_DOCUMENTATION.md` and `DATABASE_DOCUMENTATION.md`.

### Current Implementation Status (verified)
- **Completed:** Authentication/registration (BetterAuth cookie + JWT), RBAC (buyer/seller/admin, legacy `user` as buyer, banned-user blocking), seller applications (direct registration + buyer application, legacy backfill), admin application/listing/category moderation, listing CRUD + search/filter/sort/pagination, ImgBB upload UI + hardened backend (uncommitted), Stripe Checkout + signed webhooks + amount verification + idempotency + reservation/release + cancellation/resume, buyer & seller orders and fulfillment, reviews/ratings, wishlist, buyer/seller/admin dashboards, user management + ban/unban, MongoDB-aggregated analytics, responsive shadcn/ui, **Gemini AI Shopping Assistant** (`POST /api/assistant/query`, grounded in real MongoDB listings, `/assistant` chat UI; uncommitted), **Google OAuth** (Better Auth social provider config, `GoogleAuthButton` on login/register, callback at `/api/auth/callback/google`).
- **Missing:** Live Gemini API key — local `server/.env` has an empty `GEMINI_API_KEY`, so live assistant requests return generic `503` until configured (`GEMINI_MODEL` defaults to `gemini-2.5-flash`). Google Cloud Console credentials not yet configured.
- **Needs Verification:** ImgBB hardening (`tests/image-upload.test.mjs`, 11 tests) and Gemini assistant (`tests/assistant.test.mjs`, 9 backend + 3 client tests) are implemented and regression-tested with stubs, but **uncommitted**; no live ImgBB upload or real Gemini generation check recorded. Google OAuth callback URL corrected to `/api/auth/callback/google` (not `/social/google/callback`).
- **Deployment:** Unknown — no deployment manifests or documented production host; local `.env` files are gitignored and development-oriented. Vercel readiness audit completed: `app.listen()` needs conditional guard, MongoDB connection needs caching, Stripe webhook needs raw-body preservation, 8MB JSON limit vs Vercel's 4.5MB default.
- **Verification on 2026-12-23:** `server` `npm test` → **86/86 pass**; `client` `npm test` → **23/23 pass**; `client` `npm run build` → **pass** (20 routes including `/assistant`; one non-fatal `agentUpgrade` experiment warning).

### Known Bugs & Risks
1. **Low (residual):** ImgBB env-key typo, upstream error leakage, encoded-key log redaction, and HTTPS validation are fixed in the working tree with 11 regression tests, but the changes remain uncommitted.
2. **Low (resolved):** `client/src/components/listings/listing-form.jsx` previously used permissive `z.string().url()`; now mirrors server-side HTTPS-only validation (`isSafeImageUrl` with protocol/hostname/credentials checks).
3. **Medium:** `admin.service.js#reviewApplication` performs application status update and user role/sellerStatus sync as two separate writes (not atomic).
4. **Medium (partially mitigated):** Rate limiting now on `/api/assistant/query` (20 req / 60 s per IP, in-memory; login/sign-up, admin/user search, and `/api/payments/webhook` still have no throttling). JWT revocation on logout/ban unverified.
5. **Low:** Listing moderation has no `reviewedBy`/`reviewedAt`/`rejectionReason` fields; `CORS_ORIGIN` may include origins not in BetterAuth `trustedOrigins`; local `server/.env` contains development secrets and admin seed credentials.
6. **Documentation drift:** `AGENTS.md` states `SessionProvider` refreshes on focus/visibility change (removed in `1441b69`); `client/package.json` still lists unused `cn` dependency.

## Home Page Refresh (working tree)
- Reworked the homepage into a responsive hero, featured listings, four-step guide, dynamic category cards, trust benefits, available customer reviews, and a seller CTA. The hero uses `client/public/images/hero-marketplace.jpg`.
- Added `featured=true` to the public listings query; it returns only database-flagged listings with approved status. If no listing is flagged, the homepage falls back to the latest approved items. Cards include loading and empty states.
- Added Motion reveal/hover effects and smooth anchor scrolling. Build and test verification for this refresh is pending.

### Google OAuth (added 2026-12-23)
- Better Auth `socialProviders.google` configured in `server/src/config/betterAuth.js` using `env.googleClientId`/`env.googleClientSecret` (from `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`).
- Client uses `@better-auth/client` `authClient.signIn.social({ provider: "google", callbackURL: "/dashboard" })`.
- `GoogleAuthButton` component added to login and register pages with loading/error/cancellation handling and Google icon.
- **Callback URL:** `http://localhost:5000/api/auth/callback/google` (local) / `https://<api-origin>/api/auth/callback/google` (production). Note: this is Better Auth's default `/callback/{provider}` path (not `/social/google/callback`).
- **Manual setup required:** Google Cloud Console OAuth credentials with authorized redirect URI set to the callback URL above.
- **Troubleshooting:** the valid callback is `/api/auth/callback/google` (BetterAuth `/callback/:id`). The older `/api/auth/social/google/callback` path does not exist and returns 404. Use the API origin (port 5000), not the client origin (port 3000), and remove/replace any old redirect URI in Google Cloud Console.

### GitHub OAuth (added 2026-12-23)
- Better Auth `socialProviders.github` configured in `server/src/config/betterAuth.js` using `env.githubClientId`/`env.githubClientSecret` (from `GITHUB_CLIENT_ID`/`GITHUB_CLIENT_SECRET`).
- Client uses `@better-auth/client` `authClient.signIn.social({ provider: "github", callbackURL: "/dashboard" })`.
- `GitHubAuthButton` component added to login and register pages with loading/error/cancellation handling and the GitHub icon. First GitHub sign-in creates a buyer account automatically.
- **Callback URL:** `http://localhost:5000/api/auth/callback/github` (local) / `https://<api-origin>/api/auth/callback/github` (production). This is Better Auth's default `/callback/:id` path.
- **Manual setup required:** GitHub Settings > Developer settings > OAuth Apps > New OAuth App, with the callback URL above; set `GITHUB_CLIENT_ID`/`GITHUB_CLIENT_SECRET` in `server/.env`.

### Client auth client fix (2026-12-23)
- Replaced the broken `@better-auth/client@0.0.2-alpha.3` stub (returned an empty client, causing `Cannot read properties of undefined (reading 'social')`) with `better-auth@^1.7.31`, imported from `better-auth/client` in `client/src/lib/authClient.js`.
- Added `client/tests/auth-client.test.mjs` regression check for `authClient.signIn.social`.

### OAuth state storage fix (2026-12-23)
- Switched BetterAuth OAuth state storage from the `verifications` collection to an encrypted cookie (`account.storeStateStrategy: "cookie"` in `server/src/config/betterAuth.js`) so the callback no longer fails with `state_mismatch: verification not found` when the state row is missing (multiple API instances/DBs, DB reset, or a stale process).
- Server test suite still passes 86/86.

### Vercel Production-Readiness Audit (2026-12-23)
- **CORS:** `CORS_ORIGIN` must contain frontend origin(s); `CLIENT_URL` must match frontend origin (Better Auth `trustedOrigins`); `BETTER_AUTH_URL` and `NEXT_PUBLIC_API_URL` must point to backend API origin.
- **Vercel risks:** `app.listen()` needs conditional guard for serverless; MongoDB connection needs global caching; Stripe webhook needs raw-body preservation (Vercel body parser); 8MB JSON limit vs Vercel's 4.5MB default; in-memory rate limiter is per-instance.
- **No code changes made** — inspection only.
