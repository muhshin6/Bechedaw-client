# Bechedaw.com — Master Project Documentation

**Audit date:** 2026-12-23  
**Repository:** `C:\Project\Assignment-10\Bechedaw`  
**Git HEAD:** `f7eb899` (audit baseline updated 2026-12-23; working tree has documentation modifications)  
**Evidence base:** full git history (22 commits), source tree, `README.md`, `PROJECT_STATUS.md`, `AGENTS.md`, config/`.env.example`, test suites, and fresh test/build runs.  
**Companion documents:** `API_DOCUMENTATION.md` (endpoint catalog), `DATABASE_DOCUMENTATION.md` (schemas/indexes/consistency), `PROJECT_STATUS.md` (status addendum).

> **Verification standard:** Statements below are derived from git records and source files. Anything not verifiable from the repository is explicitly marked **unknown**. No dates, phases, commits, or features have been invented.

---

## 1. Project Overview

### 1.1 Purpose & Goals
Bechedaw.com is a community buy-and-sell marketplace connecting local buyers and admin-verified sellers. Per `README.md` and `client/src/app/page.js`, the intended workflow is: buyers browse/search approved listings, wishlist items, purchase via Stripe Checkout, track orders, and review delivered purchases; sellers apply for verification (directly at registration or from the buyer dashboard), create listings subject to admin approval, manage their inventory, and fulfill paid orders; admins review seller applications and listings, manage categories and users, ban abusive accounts, and view marketplace analytics.

### 1.2 Technology Stack
| Layer | Stack (verified from `package.json`) |
| --- | --- |
| Frontend | Next.js 16.5.3 App Router, JavaScript only (`components.json` `"tsx": false`), React 19.3.1, Tailwind CSS v4 (`@tailwindcss/postcss`, `tw-animate-css`), shadcn/ui (`new-york`, `radix-ui`), `react-hook-form` + `zod` + `@hookform/resolvers`, `motion`, `lucide-react`, `sonner`, `next-themes`, `class-variance-authority` |
| Backend | Express 5.3.0 (ES modules, `"type": "module"`), Mongoose 9.13.6, MongoDB driver 7.10.1, BetterAuth 1.7.31 (MongoDB adapter + JWT plugin), Zod 4.6.7, `cors`, `dotenv`, `stripe` 23.4.0 |
| Tests | Node built-in test runner (`node --test`), `mongodb-memory-server` 12.1.0; Stripe mocked via `stripe.webhooks.generateTestHeaderString` in `server/tests/orders.test.mjs` |
| Tooling | `npm run dev` / `start` / `build` / `test`; `server` also has `npm run seed:admin` |

### 1.3 Architecture
- **Monorepo with two independent apps:** `client/` (default `:3000`) and `server/` (default `:5000`). No shared workspace package.
- **Backend entry/factory:** `server/src/server.js` connects MongoDB (`config/db.js`), backfills legacy pending seller applications, seeds default categories, creates BetterAuth (`config/betterAuth.js`), builds Express via `createApp(auth)` (`app.js`), and installs graceful `SIGINT`/`SIGTERM` shutdown. Keeping `createApp` injectable (with order/review/wishlist service overrides) allows `server/tests/` to boot the real app against `mongodb-memory-server`.
- **Middleware order (`server/src/app.js`):** `app.set("trust proxy", 1)` → `corsMiddleware` → `mountAuthRoutes` (BetterAuth raw handler at `/api/auth`) → raw-body Stripe webhook → `express.json({ limit: "8mb" })` + `express.urlencoded` → `/api` router → `notFound` → `errorHandler`. BetterAuth and Stripe must precede JSON parsing because they consume raw bytes.
- **Layering:** `routes/` (RBAC + Zod validation via `middlewares/validate.middleware.js` and `asyncHandler`) → `controllers/` (thin request/response mapping) → `services/` (business logic, MongoDB access) → `models/` (Mongoose schemas). Errors use `HttpError` + centralized `errorHandler`.
- **Frontend:** `client/src/app/layout.js` wraps `ThemeProvider` (`next-themes`), `SessionProvider`, `Navbar`, and Sonner `Toaster`. `apiFetch` (`src/lib/api.js`) sends `credentials: "include"` to `NEXT_PUBLIC_API_URL` and throws `ApiError`. `getCurrentUser()` merges `/api/auth/get-session` with `/api/me` (`sellerStatus`, DB profile fields). `RoleGuard` and `dashboard-routing.js` control UI rendering/redirects only; authorization is server-enforced.

### 1.4 Database & Authentication Architecture
See `DATABASE_DOCUMENTATION.md` for full schemas, indexes, and consistency rules. Summary:
- 7 Mongoose models/collections: `users`, `categories`, `listings`, `orders`, `payments`, `reviews`, `sellerApplications`; plus BetterAuth-owned `accounts`, `sessions`, `verifications`, `jwks`.
- BetterAuth generates string `_id` values (`new ObjectId().toString()`) in `users`; `User` Mongoose model shares that collection (`image -> profileImage`). All user lookups use the native driver (`User.collection`) to avoid Mongoose ObjectId casting failures.
- `role`, `sellerStatus`, `isBanned` are BetterAuth `input: false` and server-derived in `databaseHooks.user.create.before`. Password complexity (≥6 chars, upper + lower) is enforced in the password hash hook.
- `requireAuth(auth)` accepts BetterAuth session cookies or `Authorization: Bearer <jwt>` verified with `auth.api.verifyJWT()` (JWKS), loads the user from MongoDB, and blocks `isBanned`. `requireRole`, `requireBuyer`, `requireAdmin`, and `requireApprovedSeller` enforce RBAC.

### 1.5 Third-Party Integrations
| Service | Status | Evidence |
| --- | --- | --- |
| Stripe Checkout + Webhooks | Implemented (mocked in tests; live credentials in local `server/.env`) | `services/order.service.js`, `app.js`, `server/.env.example` |
| ImgBB image upload API | Implemented; env-key typo, upstream sanitization, HTTPS URL validation and encoded-key redaction fixed in working tree (uncommitted, 2026-12-23) with 11 regression tests | `services/image.service.js`, `utils/schemas.js`, `config/env.js`, `components/listings/listing-form.jsx`, `tests/image-upload.test.mjs` |
| Google Gemini AI | Implemented via REST API (`fetch`, no SDK added); live key not configured locally | `config/env.js`, `services/gemini.service.js`, `services/assistant.service.js`, `server/.env.example`, `client/src/components/assistant/shopping-assistant.jsx` |
| MongoDB Atlas | Local `server/.env` points to a configured cluster per `PROJECT_STATUS.md`; exact host/credentials not disclosed | `PROJECT_STATUS.md` Notes |

---

## 2. Complete Development History

### 2.1 Evidence & Method
- `git log` contains **41 commits** (`git rev-list --count HEAD` = 41), all authored by `muhshin6`. Working tree has documentation modifications (API_DOCUMENTATION.md, PROJECT_MASTER_DOCUMENTATION.md, PROJECT_STATUS.md).
- `PROJECT_STATUS.md` documents 10 thematic phases (plus an initial Inspection/Setup phase). **Phase boundaries in the document do not map 1:1 to commit order** — for example, the document's Phase 9 (Reviews/Wishlist) corresponds to commit `19ad7bf` (2026-12-21 22:04:25), which precedes the commits that completed its Phase 8 (Buyer workflow/Orders: `0857bb5`, `44fd661`, `20c9b62`–`cbe0636` on 2026-12-22/23). The chronological commit table below is the authoritative timeline; the phase summaries that follow group work thematically as documented.
- **Unknown:** pre-Phase 1 workspace history, the original assignment PDF's full text (only summarized in `PROJECT_STATUS.md`), deployment dates, and definitions of "Phases 11–14" mentioned in `PROJECT_STATUS.md`.

### 2.2 Chronological Commit Timeline (verified)

| # | Commit | Timestamp (+06:00) | Subject | Thematic phase |
| --- | --- | --- | --- | --- |
| 1 | `8b2c3a6` | 2026-12-20 13:41 | feat: add marketplace database models | Phase 2/3 — Setup & Models |
| 2 | `51dd0c5` | 2026-12-20 13:57 | feat: implement authentication and role-based authorization | Phase 4 |
| 3 | `205fe3c` | 2026-12-20 14:13 | feat: build frontend authentication and dashboards | Phase 5 |
| 4 | `9bf144d` | 2026-12-20 14:27 | feat: integrate shadcn UI component system | UI migration |
| 5 | `a0255b2` | 2026-12-20 19:11 | feat: implement marketplace listings and search | Phase 6 |
| 6 | `7289c50` | 2026-12-20 20:17 | fix: resolve MongoDB and BetterAuth index conflict | Phase 6 fix |
| 7 | `342fcde` | 2026-12-20 20:54 | feat: implement secure admin authentication and initialization | Phase 7 |
| 8 | `4a185b5` | 2026-12-21 18:07 | fix: support legacy user dashboard routing | Routing fix |
| 9 | `eb44883` | 2026-12-21 19:03 | feat: implement moderation manager for admin listing approvals | Phase 7 |
| 10 | `15c873c` | 2026-12-21 19:10 | feat: implement buyer-to-seller application workflow with admin review process | Phase 8 |
| 11 | `00df742` | 2026-12-21 21:18 | feat: implement orders and Stripe payments | Phase 8 |
| 12 | `19ad7bf` | 2026-12-21 22:04 | feat: implement reviews ratings and wishlist | Phase 9 |
| 13 | `0857bb5` | 2026-12-21 22:39 | feat: add seller registration, application management, and admin controls | Phase 8 |
| 14 | `44fd661` | 2026-12-21 22:57 | feat: implement admin application and moderation managers with backend support for legacy seller backfill | Phase 8 |
| 15 | `dd299df` | 2026-12-21 23:02 | feat: implement listing details view, buyer middleware, and order checkout routing | Buyer/order fix |
| 16 | `1441b69` | 2026-12-22 00:12 | feat: add seller image upload support and listing management forms | Phase 6/8 — ImgBB |
| 17 | `20c9b62` | 2026-12-22 19:51 | feat: add seller dashboard, listings management, and order processing pages | Order flows |
| 18 | `063403e` | 2026-12-22 20:51 | feat: implement seller dashboard, listings management, and related tests | Seller dashboard |
| 19 | `3177dcd` | 2026-12-22 21:03 | feat: add seller dashboard page, order management panel, and order processing backend | Order flows |
| 20 | `862eca6` | 2026-12-22 22:01 | feat: add order checkout, buyer order management, and listing purchase flows | Order flows |
| 21 | `10f9e7b` | 2026-12-23 00:30 | feat: implement orders management for buyers and sellers | Order flows |
| 22 | `cbe0636` | 2026-12-23 01:00 | feat: implement order management panel component, service, and tests | Order flows |
| 23 | `67888d3` | 2026-12-23 01:29 | feat: add admin user management and marketplace analytics dashboard with tests | Phase 10 |

*(23 commits total: root `8b2c3a6` plus 22 subsequent commits.)*

### 2.3 Phase-by-Phase History

#### Phase 1 — Inspection & Phase 2 — Setup (`8b2c3a6`, 2026-12-20 13:41)
- **Objective:** Greenfield bootstrap (workspace reported empty; no prior code to preserve).
- **Backend:** Express 5 ESM app factory (`server/src/app.js`), `server.js`, CORS config (`config/cors.js`), env validation (`config/env.js`, throws on unsubstituted `${...}` in `MONGODB_URI`), MongoDB connection (`config/db.js`), error middleware, health route, initial BetterAuth config, `.env.example`.
- **Frontend:** Next.js 16 App Router JS project, Tailwind v4, `components.json`, `jsconfig.json` `@/*` alias, `src/lib/api.js`, `src/lib/utils.js`, minimal root layout/page and shadcn placeholder.
- **Database:** Created all 7 Mongoose models + `models/index.js` barrel (`User`, `Category`, `Listing`, `Order`, `Payment`, `Review`, `SellerApplication`) with enums, defaults, refs, unique indexes, timestamps, and rating validation.
- **Tests/verification (per `PROJECT_STATUS.md`):** Boot against temporary in-memory MongoDB → `/api/health` 200, `/api/auth/get-session` 200; client `GET /` 200. No test files committed in this commit.
- **Bug/fix:** None recorded.

#### Phase 4 — Authentication & Authorization (`51dd0c5`, 2026-12-20 13:57)
- **Objective:** Real BetterAuth-backed auth with server-derived roles and RBAC.
- **Backend:** `config/betterAuth.js` (MongoDB adapter, string ID generator, email/password + complexity hook, JWT plugin, `users` model mapping `image -> profileImage`, `input: false` on `role`/`sellerStatus`/`isBanned`, `databaseHooks.user.create.before` role derivation), `services/auth.service.js`, `middlewares/auth.middleware.js` (`requireAuth`, `requireRole`, `requireApprovedSeller`), `routes/me.routes.js` (`GET /api/me`), `routes/auth.routes.js` (`toNodeHandler` before `express.json()`), `test: node --test` script, `server/tests/auth.test.mjs` (9 tests).
- **Frontend:** `client/src/lib/auth.js` and `api.js` updated for BetterAuth error shape (`message`/`code`), per `PROJECT_STATUS.md`.
- **Tests:** 9/9 passing (role injection, weak password, pending/approved sellers, RBAC, cookie + JWT, tampered JWT, banned accounts, logout).

#### Phase 5 — Frontend Foundation & Auth UI (`205fe3c`, `9bf144d`, 2026-12-20 14:13 / 14:27)
- **Objective:** Session-aware client shell, login/register, and role-based dashboards; then migrate to shadcn/ui.
- **Frontend:** `SessionProvider`, `RoleGuard`, responsive `Navbar`, `src/lib/auth.js`, `src/lib/api.js`, `/login`, `/register` (Buy/Sell radio selection with mirrored validation), `/dashboard` + buyer/seller/admin dashboard placeholders; installed shadcn components (`button`, `input`, `label`, `card`, `dialog`, `dropdown-menu`, `sheet`, `avatar`, `badge`, `select`, `form`, `skeleton`, `sonner`, `radio-group`), `motion/react` fades, Sonner toasts, `@import "tw-animate-css"` + `@custom-variant dark`.
- **Bugs fixed (documented):** generated shadcn imports pointed to a stray `cn` package → fixed to `@/lib/utils`; CLI omitted `lucide-react`, `class-variance-authority`, `tw-animate-css` → installed explicitly.
- **Verification:** `npm run build` passed; browser check of `/login` and `/register` showed no console errors and working mobile Sheet (per `PROJECT_STATUS.md`).

#### Phase 6 — Marketplace Listings & Search (`a0255b2`, `7289c50`, 2026-12-20 19:11 / 20:17)
- **Objective:** Public catalog, seller listing CRUD, validation, and search/filter/sort/pagination.
- **Backend:** `models/Listing.js` + `Category.js`, `services/listing.service.js` (`browseListings`, `getPublicListing`, `getCategoryListings`, `createListing`, `getSellerListings`, `getSellerListing`, `updateSellerListing`, `deleteSellerListing`, `enrichListings`), `controllers/listing.controller.js`, `routes/listings.routes.js`, `routes/categories.routes.js`, `routes/index.js`, `middlewares/validate.middleware.js`, `utils/{schemas,async-handler,http-error,objectId}.js`, `server/tests/listings.test.mjs`.
- **Frontend:** `components/listings/{listing-card,listing-grid,listing-form}.jsx`, `components/ui/{radio-group,textarea}.jsx`, `src/lib/listings.js`, pages `/`, `/listings`, `/listings/[id]`, `/categories`, `/categories/[id]`, seller listing manager in `/dashboard/seller`.
- **Bug fixed (`7289c50`):** MongoDB/BetterAuth index conflict on `users.email` (`email_1` vs BetterAuth's `users_email_uidx`); `config/db.js` now awaits `model.init()` (ignoring code `85`) and uses the top-level `mongodb` driver for BetterAuth's adapter so equivalent index errors are recognized.
- **Tests:** 16/16 passing (`auth.test.mjs` + `listings.test.mjs`), verifying approved-seller gating, pending invisibility, ownership isolation, ObjectId/category/payload validation, partial PATCH preservation. Build passed.

#### Phase 7 — Admin Management System (`342fcde`, `4a185b5`, `eb44883`, 2026-12-20 20:54 – 2026-12-21 19:03)
- **Objective:** Secure single-admin initialization, category CRUD, seller application review, and listing moderation.
- **Backend:** `routes/admin.routes.js` (`requireAuth` + `requireAdmin`), `controllers/admin.controller.js`, `services/admin.service.js` (categories with duplicate-name 409 and reference guard; applications with atomic `pending → approved/rejected` review, reviewer metadata, and native `users` role/sellerStatus sync; listing moderation `pending → approved/rejected`), Zod admin schemas; `scripts/seed-admin.js` + `services/seedAdmin.service.js` (`npm run seed:admin` via BetterAuth, idempotent, validates env inputs, refuses to promote an existing non-admin email); `server/tests/admin.test.mjs` (admin seeding/RBAC) and `server/tests/admin-management.test.mjs` (10 tests).
- **Frontend:** `/dashboard/admin` with `admin-shared.jsx`, `category-manager.jsx`, `application-manager.jsx`, `moderation-manager.jsx`; `src/lib/admin.js`, endpoint map in `src/lib/api.js`; `dashboard-routing.js`, `role-guard.jsx`, `navbar.jsx`, `/dashboard` legacy `"user"` role support (`4a185b5`) with `client/tests/dashboard-routing.test.mjs` (6 tests).
- **Database:** No schema additions; listing moderation records only status (no `reviewedBy`/`reviewedAt`/`rejectionReason`, intentionally deferred).
- **Tests:** 31/31 backend tests, 6/6 client routing tests, build passed.

#### Phase 8 — Buyer Workflow, Orders & Payments (`15c873c`, `00df742`, `19ad7bf`, `0857bb5`, `44fd661`, `dd299df`, `1441b69`, `20c9b62`, `063403e`, `3177dcd`, `862eca6`, `10f9e7b`, `cbe0636`, 2026-12-21 19:10 – 2026-12-23 01:00)
- **Objective:** Two seller-application paths with admin review; Stripe Checkout orders, webhook verification, reservations, fulfillment; reviews/wishlist; seller image uploads; buyer/seller order dashboards.
- **Backend:**
  - `/api/buyer` router (`requireAuth` + `requireBuyer`), `services/buyer.service.js` (buyer application submission/cancellation, direct-registration application creation, `backfillPendingSellerApplications()` for legacy pending sellers marked `legacyRegistration: true`).
  - `betterAuth.js` `databaseHooks.user.create.after` creates the pending seller application for `accountType === "sell"`; `createSellerApplicationSchema` validation.
  - `models/Listing.js` gained `reservedOrderId`, `reservationExpiresAt`, `soldOrderId`; `models/Order.js` gained `checkoutSessionId`, `buyerHistoryRemovedAt`.
  - `services/order.service.js` (~1,170 lines): checkout creation with 35-minute reservation, amount/currency/session verification, idempotent webhook handling (`handleWebhook`), signed raw-body verification in `app.js`, buyer checkout cancellation/continuation/history removal, reconciliation of paid sessions, seller status transitions.
  - `services/review.service.js`, `services/wishlist.service.js`, `services/image.service.js` (ImgBB), `services/seedCategories.service.js`.
  - Extensive Zod schemas and tests: `buyer-application.test.mjs`, `orders.test.mjs`, `reviews-wishlist.test.mjs`, expanded `admin-management.test.mjs`, `auth.test.mjs`, `admin.test.mjs`, `listings.test.mjs`.
- **Frontend:** `components/buyer/seller-application.jsx`, `components/buyer/wishlist-panel.jsx`, `components/listings/listing-reviews.jsx`, `components/orders/{orders-panel,order-details,review-form}.jsx`, `/checkout/success`, `/checkout/cancelled`, `/dashboard/buyer/orders`, `/dashboard/buyer/orders/[id]`, `/dashboard/seller/orders`, `/dashboard/seller/orders/[id]`, expanded `/listings/[id]` (checkout dialog, wishlist toggle, reviews), `/register` seller fields, `src/lib/{applications,orders,reviews,wishlist,registration}.js`, `client/tests/{registration,order-status}.test.mjs`.
- **Tests (documented at phase milestones):** 42/42 backend + 6/6 client (orders/payments), 46/46 backend + 6/6 client (reviews/wishlist), 49/49 backend + 8/8 client (buyer workflow). All `npm run build` passes.
- **Bugs/fixes discovered and applied:**
  - `7289c50`-era index conflict (Phase 6) and `dd299df` buyer middleware/dashboard routing refinements.
  - `44fd661`: legacy pending sellers created before application capture were backfilled into the admin queue once, with labeled placeholders for unavailable document details.
  - `10f9e7b`/`cbe0636`: refined Stripe session verification, cancellation, resume leases, and dashboard payment-state display (`verification_unavailable`, `processing`, `legacyAbandonedPayment` recovery).
  - **Bug introduced in `1441b69`, fixed in working tree (uncommitted, 2026-12-23):** `server/src/services/image.service.js` used `env.IMGBB_API_KEY` while `config/env.js` exports `env.imgbbApiKey` → uploads sent `key=undefined`, and upstream ImgBB error text was returned verbatim to clients. Corrected to `env.imgbbApiKey`, upstream errors now return a generic 502 with redacted server-side logging (including URL/JSON-encoded keys), missing config returns a generic 503, returned image URLs are validated as HTTPS-only, and `utils/schemas.js` rejects unsafe image URL protocols. Covered by 11 regression tests in `server/tests/image-upload.test.mjs` (§6.2, §5.2).

#### Phase 9 — Reviews, Ratings & Wishlist (`19ad7bf`, 2026-12-21 22:04)
- Documented after Phase 8 in `PROJECT_STATUS.md` but committed earlier (see §2.1).
- One integer 1–5 review per paid, delivered order; unique `orderId`; buyer ownership checked and IDs derived from order; public listing reviews include listing/seller averages; sold listings remain publicly viewable for review display while absent from browse results. Wishlist stores ObjectId listing refs on `users.wishlist` via native driver.
- Tests: `server/tests/reviews-wishlist.test.mjs`; documented 46/46 backend, 6/6 client, build passed.

#### Phase 10 — Admin User Management & Marketplace Analytics (`67888d3`, 2026-12-23 01:29)
- **Objective:** Safe user search/details/ban-unban and aggregated marketplace analytics.
- **Backend:** `services/admin.service.js` additions (`listUsers`, `getUser`, `setUserBanned`, `getMarketplaceAnalytics` with `$group`/`$lookup`/`$facet` on `users`, `listings`, `orders`, `payments`), `controllers/admin.controller.js`, `routes/admin.routes.js`, `adminUserQuerySchema`/`adminUserStatusSchema`; native-collection access prevents string/ObjectId mismatch; self-ban and admin-account changes blocked (`409`); paid revenue requires both `Payment.status === "paid"` and linked `Order.paymentStatus === "paid"`.
- **Frontend:** `components/admin/user-manager.jsx` (search, role filter, pagination, details dialog, ban/unban confirmation), `components/admin/analytics-overview.jsx` (metric cards + CSS bar charts), `SellerManager` reused for Approved Sellers (`status=approved`), `src/lib/admin.js`, `client/tests/admin-management.test.mjs`.
- **Tests:** documented 59/59 backend, 20/20 client, build passed; **confirmed by fresh run on 2026-12-23** (§8).

#### Post-Audit Working-Tree Implementation (2026-12-23, uncommitted)
- **Objective:** resolve ImgBB security findings and implement the missing Gemini AI Shopping Assistant (no new commit hash; changes sit in the working tree on top of `67888d3`).
- **ImgBB hardening:** fixed `env.imgbbApiKey` typo; generic `502`/`503` errors; redaction of raw, form-encoded, URL-encoded, and JSON-encoded key variants in server logs; HTTPS-only validation of ImgBB's returned URL; `utils/schemas.js` HTTPS-only listing/category image URL validation; 11 regression tests in `server/tests/image-upload.test.mjs`.
- **Gemini AI Shopping Assistant:** added `POST /api/assistant/query` (public) with Zod validation (`assistantQuerySchema`), route-scoped in-memory rate limiting (`middlewares/rate-limit.middleware.js`, 20 req / 60 s per IP by default, `429` + `Retry-After`, configurable via `ASSISTANT_RATE_LIMIT_MAX`/`ASSISTANT_RATE_LIMIT_WINDOW_MS`), `services/gemini.service.js` (Gemini REST client via built-in `fetch`, `x-goog-api-key` header, 12 s timeout, structured JSON output), `services/assistant.service.js` (MongoDB context selection of approved/unreserved listings via `enrichListings`, strict system instruction, prompt-injection defenses, response allowlisting and URL stripping), `controllers/assistant.controller.js`, `routes/assistant.routes.js`, and DI wiring in `app.js`/`routes/index.js`. Frontend: `/assistant` page, `components/assistant/shopping-assistant.jsx` (chat with loading/empty/error states and verified listing cards), `lib/assistant.js`, `lib/api.js` endpoint, Navbar link, homepage CTA. Env: `GEMINI_API_KEY` + optional `GEMINI_MODEL` (default `gemini-2.5-flash`). No database schema changes; no dependencies installed.
- **Tests:** `server/tests/assistant.test.mjs` (9 tests, real `mongodb-memory-server` listings + stubbed Gemini, including rate-limit allowed/exceeded/reset/isolation coverage), `client/tests/assistant.test.mjs` (3 tests). Full suites: **79/79 server**, **23/23 client**, `npm run build` passes with 16 routes.

#### Phases 11–14
- Listed as "Not Started" in `PROJECT_STATUS.md`. Their exact scope is **unknown** from repository evidence; commits beyond the original 23 exist (current HEAD `f7eb899`, 41 total commits).

---

## 3. Current Feature Inventory

Verdicts are based on source + tests at HEAD `f7eb899`. "Completed" means implemented and covered by backend tests or verified by production build; it does **not** imply live production deployment.

| Feature | Status | Evidence |
| --- | --- | --- |
| Authentication and registration | **Completed** | `config/betterAuth.js`, `app/login/page.jsx`, `app/register/page.jsx`, `server/tests/auth.test.mjs` |
| BetterAuth and JWT verification | **Completed** | `betterAuth.js` (`jwt()` plugin), `services/auth.service.js` (`verifyJWT`, `getSession`), `auth.test.mjs` (cookie + JWT, tampered JWT) |
| Role-based access control | **Completed** | `middlewares/auth.middleware.js`, `requireRole`/`requireBuyer`/`requireAdmin`/`requireApprovedSeller`; `auth.test.mjs`, `admin.test.mjs` |
| Buyer, Seller, Admin roles | **Completed** | `models/User.js` enum; server-derived role in `databaseHooks`; legacy `"user"` treated as buyer |
| Seller application and approval | **Completed** | `services/buyer.service.js`, `services/admin.service.js#reviewApplication`, `SellerApplication` partial unique index, `buyer-application.test.mjs` |
| Product listing CRUD | **Completed** | `services/listing.service.js`, `routes/listings.routes.js` (approved seller + ownership + unreserved guard), `listings.test.mjs` |
| Admin listing approval | **Completed** | `admin.service.js#reviewListing` (pending-only transitions), `admin-management.test.mjs`; *audit metadata fields absent* |
| Categories | **Completed** | `Category.js`, `seedCategories.service.js`, `services/admin.service.js` CRUD + reference guard, `admin-management.test.mjs` |
| Advanced search, filtering, sorting, pagination | **Completed** | `listingQuerySchema`, `listing.service.js#publicFilter`, `sortMap`, `/listings` page; `listings.test.mjs` |
| Wishlist | **Completed** | `services/wishlist.service.js`, `components/buyer/wishlist-panel.jsx`, `reviews-wishlist.test.mjs` |
| Reviews and ratings | **Completed** | `services/review.service.js`, `Review` unique `orderId`, `review-form.jsx`, `listing-reviews.jsx`, `reviews-wishlist.test.mjs` |
| Buyer orders | **Completed** | `order.service.js#getOrderList/getOrder`, `/api/buyer/orders*`, `/dashboard/buyer/orders*`, `orders.test.mjs` |
| Seller order management | **Completed** | `order.service.js#getOrderList/updateSellerOrderStatus`, `/api/seller/orders*`, `/dashboard/seller/orders*`, `orders.test.mjs` |
| Stripe Checkout | **Completed** | `order.service.js#createCheckoutOrder`, `clientUrl` success/cancel URLs, `checkout/success`, `checkout/cancelled`, mocked Stripe in `orders.test.mjs` |
| Payment verification and webhooks | **Completed** | `app.js` raw body, `handleWebhook`, `applyPaidCheckout`, `verifyPaidCheckout`/`reconcilePaidCheckout`, signature/amount/currency checks, `orders.test.mjs` |
| Checkout cancellation | **Completed** | `cancelBuyerCheckout`, `POST /api/buyer/orders/:id/cancel`, `removeBuyerOrderHistory`, `/checkout/cancelled`, `orders.test.mjs` |
| Listing reservation and release | **Completed** | `Listing.reservedOrderId`/`reservationExpiresAt`/`soldOrderId`, 35-min expiry, `reserveListingForOrder`/`releaseUnpaidReservation`, `orders.test.mjs` |
| Buyer Dashboard | **Completed** | `/dashboard/buyer` (OrdersPanel, WishlistPanel, SellerApplicationPanel), `/dashboard/buyer/orders*` |
| Seller Dashboard | **Completed** | `/dashboard/seller` (pending gate, listing CRUD modal, OrdersPanel), `/dashboard/seller/orders*` |
| Admin Dashboard | **Completed** | `/dashboard/admin` (AnalyticsOverview, UserManager, CategoryManager, SellerManager, ApplicationManager, ModerationManager) |
| User management and ban/unban | **Completed** | `admin.service.js#listUsers/getUser/setUserBanned`, `user-manager.jsx`, `admin-management.test.mjs` |
| Analytics and MongoDB aggregation | **Completed** | `admin.service.js#getMarketplaceAnalytics`, `analytics-overview.jsx`, `admin-management.test.mjs` |
| Gemini AI Shopping Assistant | **Completed (uncommitted; live key needs configuration)** | `POST /api/assistant/query` with route-scoped rate limiting, `services/{gemini,assistant}.service.js`, `middlewares/rate-limit.middleware.js`, `server/tests/assistant.test.mjs` (9 tests), `/assistant` page + `components/assistant/shopping-assistant.jsx`, `client/tests/assistant.test.mjs` (3 tests) |
| Google OAuth (Better Auth) | **Completed (credentials not configured)** | `socialProviders.google` in `config/betterAuth.js`, `client/src/lib/authClient.js`, `client/src/components/ui/google-auth-button.jsx`, Google button on login/register pages. Callback URL: `/api/auth/callback/google`. Requires `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` in `server/.env` and Google Cloud Console redirect URI registration. |
| GitHub OAuth (Better Auth) | **Completed (credentials not configured)** | `socialProviders.github` in `config/betterAuth.js`, `client/src/components/ui/github-auth-button.jsx`, GitHub button on login/register pages. Callback URL: `/api/auth/callback/github`. Requires `GITHUB_CLIENT_ID`/`GITHUB_CLIENT_SECRET` in `server/.env` and a GitHub OAuth App with the callback URI registered. |
| ImageBB image uploads | **Completed (uncommitted fix; regression-tested)** | `POST /api/seller/images`, `image.service.js`, `utils/schemas.js`, `listing-form.jsx`; `env.imgbbApiKey` fix, generic 502/503, HTTPS-only URL checks, encoded-key redaction covered by `server/tests/image-upload.test.mjs` (11 tests, 2026-12-23) |
| Responsive UI | **Completed** | Tailwind v4 responsive grids, shadcn `Sheet` mobile nav, `admin-shared.jsx` responsive tables; `npm run build` passes (no automated browser/E2E check in this audit) |

---

## 4. Database & API Reference

- **Full endpoint catalog:** `API_DOCUMENTATION.md` (54 explicit endpoints across auth, core, public catalog, seller listings/images, buyer, seller orders, admin, assistant, webhook).
- **Schemas, indexes, relationships, consistency:** `DATABASE_DOCUMENTATION.md`.

---

## 5. Security Audit

### 5.1 Verified Controls
- **Authentication:** BetterAuth session cookies and JWTs resolved exclusively via BetterAuth APIs (`auth.api.getSession`, `auth.api.verifyJWT`); `requireAuth` loads the live DB user and blocks `isBanned` (`403`).
- **Authorization:** `role`/`sellerStatus`/`isBanned` are `input: false` and derived server-side; client role checks only control UI. Seller routes require `requireApprovedSeller`; all admin routes use `requireAdmin`; buyer/seller order endpoints scope by session `buyerId`/`sellerId`, and listing CRUD scopes by `sellerId` + `reservedOrderId: null`.
- **Input validation:** Zod schemas on all bodies/queries/params; ObjectId format validation; `escapeRegex` on user-supplied regex filters; base64 + magic-byte checks on images; 8 MB JSON body cap.
- **Stripe:** raw body + `Stripe-Signature` verified with `constructEvent` before processing; `applyPaidCheckout` checks `payment_status`, `amount_total` against server `order.amount`, currency, session ID, `metadata.orderId`/`client_reference_id`, and matching `Payment` record; conditional `findOneAndUpdate` predicates make paid transitions and reservation release idempotent.
- **Admin protections:** self-ban and any admin-role ban/unban rejected (`409`); admin seeding goes through BetterAuth so string `_id` types stay consistent; safe projections omit password/hash fields.
- **Secret management:** `.env` / `.env.local` are gitignored; only `.env.example` files are tracked (no secret values appear in git or this report).
- **AI grounding & prompt injection:** `GEMINI_API_KEY` is sent only via server-side `x-goog-api-key` header (never in URLs, responses, or logs); system instruction is separate from user content, both question and catalog are labeled untrusted data and control-char-sanitized, `responseSchema` enforces structured JSON, returned `listingIds` are allowlisted against the exact MongoDB catalog sent (approved, unreserved only), model-supplied URLs are stripped from `answer`, and client link rendering requires `/listings/<24-hex ObjectId>`.
- **Assistant rate limiting:** `POST /api/assistant/query` alone applies an in-memory per-IP fixed-window limiter (default 20 req / 60 s, configurable); rejection returns `429` with `Retry-After` and a safe message before any Gemini call. Other routes are unaffected.

### 5.2 Risks & Findings (no secret values disclosed)

| Severity | Finding | Evidence / Impact |
| --- | --- | --- |
| **Low (residual)** | ImgBB fix and tests are uncommitted | `image.service.js` uses `env.imgbbApiKey`, returns generic `502 "Image upload failed. Please try again later."` / `503 "Image uploads are temporarily unavailable."`, validates ImgBB's returned URL as HTTPS without credentials, and redacts raw/URL-encoded/JSON-encoded keys, `key=` & `key%3D` params, Bearer tokens, and common secret prefixes (300-char cap). Covered by 11 tests in `tests/image-upload.test.mjs`. |
| **Low (residual)** | Client-side listing form URL validator still permissive | `client/src/components/listings/listing-form.jsx` uses `z.string().trim().url()`, which accepts `javascript:`/`data:`. Server-side `utils/schemas.js` now rejects them (HTTPS-only, ≤2048 chars), but mirroring the rule client-side would improve UX. |
| **Low (residual)** | Live Gemini key not configured; assistant changes uncommitted | Local `server/.env` has an empty `GEMINI_API_KEY`, so live calls return generic `503` until a real key is set. Gemini responses were verified only with a stubbed client in tests; no live Gemini API call was made. |
| **Medium** | Non-atomic application review + user sync | `admin.service.js#reviewApplication` updates `SellerApplication` conditionally, then separately updates `User.collection`. A failure between the two writes can leave an approved application with an unpromoted user. |
| **Medium (partially mitigated)** | Rate limiting only on the assistant route | `/api/assistant/query` is now limited (20 req / 60 s per IP, in-memory); login/sign-up, admin/user search, and `/api/payments/webhook` still have no throttling. Multi-instance deployments need a shared rate-limit store (in-memory buckets are per process). |
| **Medium** | JWT revocation on logout/ban not explicitly implemented | `sign-out` invalidates the cookie session; Bearer JWTs remain valid until expiry (issuer/JWKS verified each request). `isBanned` is checked on every authenticated request, but a previously issued JWT for a logged-out user is not denylisted. **Needs verification** of BetterAuth's default JWT TTL and session/JWT linkage. |
| **Low** | No listing moderation audit trail | `Listing` has no `reviewedBy`, `reviewedAt`, or `rejectionReason`; cannot attribute approval/rejection decisions. |
| **Low** | Origin alignment requirement | `cors.js` allows comma-separated `CORS_ORIGIN` with credentials, while `betterAuth.js` sets `trustedOrigins: [env.clientUrl]` only. Extra CORS origins would pass CORS but fail BetterAuth origin checks. |
| **Low** | Large JSON body limit on all routes | `express.json({ limit: "8mb" })` applies globally, not just to image upload. |
| **Low** | Local dev secrets present on disk | `server/.env` includes `ADMIN_PASSWORD` and third-party keys; must be removed/rotated and supplied by a secret manager in production. |
| **Needs verification** | Cookie `SameSite`/`Secure` and CSRF posture in production | Depends on BetterAuth defaults over HTTPS and `BETTER_AUTH_URL`; not testable from local source alone. |

---

## 6. Testing Report

### 6.1 Fresh Results (executed 2026-12-23 after final changes)

| Command | Result |
| --- | --- |
| `server/`: `npm test` (`node --test tests/*.test.mjs`) | **79 passed, 0 failed** (9,363 ms), using `mongodb-memory-server`, mocked Stripe/ImgBB/Gemini clients |
| `client/`: `npm test` (`node --test tests/*.test.mjs`) | **23 passed, 0 failed** (299 ms) |
| `client/`: `npm run build` (`next build`, Turbopack) | **Passed** — compiled in 2.5 s, 16 static/dynamic routes generated (including `/assistant`); one non-fatal experiment warning (`agentUpgrade` in `next.config.mjs`) |

Note: `server/tests/orders.test.mjs` and `server/tests/assistant.test.mjs` intentionally log `HttpError` objects (status 503/502) during negative tests; those tests pass.

### 6.2 Test Files & Coverage

**Backend (`server/tests/`):**
| File | Coverage |
| --- | --- |
| `auth.test.mjs` | Sign-up role injection, weak password, buyer/seller roles, cookie + JWT auth, tampered JWT, banned users, logout, unique email, legacy `"user"` RBAC |
| `admin.test.mjs` | `seedAdmin` env validation, duplicate-email refusal, single-admin creation, seeded admin RBAC |
| `admin-management.test.mjs` | Admin RBAC, category CRUD + reference guard, seller listing & search, user search/details/ban-unban + self/admin protection, application review, listing moderation, legacy seller backfill, analytics paid-only revenue |
| `buyer-application.test.mjs` | Buyer application RBAC/validation/field injection, duplicate pending, cancellation, admin approval/rejection, re-application, data preservation |
| `listings.test.mjs` | Approved-seller gating, server-owned identity, ObjectId/category/payload validation, browse filters/sort/pagination, public detail gating & enrichment, seller ownership isolation, active categories |
| `orders.test.mjs` | Checkout reservation & server price, buyer/seller ownership, Stripe signature verification & webhook idempotency, verification/reconciliation, cancellation, expiry/retry/resume leases, async payment failure, legacy expiry recovery |
| `reviews-wishlist.test.mjs` | Review eligibility (paid + delivered only), one review per order, listing/seller averages, sold-listing detail, wishlist add/view/remove & role denial |
| `image-upload.test.mjs` | ImgBB `key` equals `env.imgbbApiKey` (regression for `env.IMGBB_API_KEY` bug), HTTPS display URL mapping, generic 503 config error, empty/bad base64/oversized 400, magic-byte type check 400, generic 502 + `errorHandler` response body, redaction of raw/URL-encoded/JSON-encoded key variants, rejection of non-HTTPS/malformed ImgBB URLs, HTTPS-only listing/category image schemas |
| `assistant.test.mjs` | Public query validation; grounding in real approved/unreserved MongoDB listings (exact title/price/image/url/seller/category), exclusion of pending/sold/reserved, invented-ID filtering and URL stripping, prompt-injection neutralization in question and catalog, header-based key delivery + generic 502/503 errors, rate-limit allowed/429/Retry-After/reset/per-IP isolation and non-impact on unrelated routes, grounded empty catalog state |

**Client (`client/tests/`):**
| File | Coverage |
| --- | --- |
| `admin-management.test.mjs` | `getAdminUsers`, `getAdminUser`, `setAdminUserBanned`, `getAdminAnalytics` request URLs/payloads/credentials |
| `dashboard-routing.test.mjs` | New/legacy buyer, seller, admin routing; banned/unknown roles |
| `order-status.test.mjs` | Payment/status labels, continue/cancel/remove-history predicates, order API helper endpoints |
| `registration.test.mjs` | Buyer vs direct-seller registration payloads |
| `assistant.test.mjs` | `askAssistant` endpoint/credentials/payload, API error propagation, suggestions, client-side listing URL allowlist |

### 6.3 Integration Tests
Backend tests are integration tests that boot `createApp(auth)` with injected services (Stripe, ImgBB, Gemini stubs) against an ephemeral in-memory MongoDB and exercise real BetterAuth endpoints, session cookies, RBAC, webhook signatures, and real MongoDB listing catalogs. There is no full-stack browser E2E suite.

### 6.4 Known Untested Areas & Limitations
- `services/image.service.js` now has 11 unit/regression tests (`tests/image-upload.test.mjs`) covering the `env.imgbbApiKey` key parameter, generic 503/502 responses through `errorHandler`, encoded-key redaction, HTTPS-only returned URL validation, input validation, and server-side image URL schemas. Live ImgBB responses and JPEG/GIF/WebP magic-byte branches are not exercised against the real service.
- `services/seedCategories.service.js` verified indirectly (test setup inserts categories directly); no dedicated test file.
- No React component rendering or browser interaction tests; client tests are pure helper/API-mock unit tests.
- No tests for `apiFetch` error handling, `SessionProvider`, `RoleGuard` component behavior, `ListingForm`, or responsive layouts.
- No performance/load, accessibility, or security-penetration tests.
- Stripe, ImgBB, and Gemini are always stubbed; no live third-party API calls (Stripe Checkout/webhook, ImgBB upload, Gemini generation) are recorded in the repo.

---

## 7. Deployment Status

### 7.1 Verified vs Unknown
- **Frontend deployment:** **Unknown.** No deployment configuration (`vercel.json`, Dockerfile, CI/CD workflow, or platform manifests) exists in the repository. `client/.env.local` and a built `client/.next` directory exist locally; `npm run build` succeeds.
- **Backend deployment:** **Unknown.** No deployment manifest or documented production host. Local `server/.env` is set to `PORT=5000`, `NODE_ENV=development`, `BETTER_AUTH_URL=http://localhost:5000`, `CORS_ORIGIN=http://localhost:3000`, `CLIENT_URL=http://localhost:3000`, `STRIPE_CURRENCY=bdt`; `client/.env.local` has `NEXT_PUBLIC_API_URL=http://localhost:5000` and `NEXT_PUBLIC_CURRENCY=BDT`.
- **Database hosting:** `PROJECT_STATUS.md` states the server connects to a configured MongoDB Atlas cluster and `/api/health` + `/api/auth/get-session` returned 200; the exact cluster/DB name is not disclosed here. Test runs use `mongodb-memory-server`.
- **Actual production URLs, go-live dates, and uptime:** **Unknown.**

### 7.2 Required Environment Variables
**`server/.env`** (template `server/.env.example`): `PORT`, `NODE_ENV`, `MONGODB_URI` (real URL-encoded values; `dotenv` does not expand `${...}`), `CORS_ORIGIN`, `CLIENT_URL`, `BETTER_AUTH_SECRET` (≥32 chars), `BETTER_AUTH_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_CURRENCY`, `IMGBB_API_KEY`, `GEMINI_API_KEY` (optional `GEMINI_MODEL`, default `gemini-2.5-flash`; optional `ASSISTANT_RATE_LIMIT_MAX`=20 and `ASSISTANT_RATE_LIMIT_WINDOW_MS`=60000), plus `ADMIN_NAME`/`ADMIN_EMAIL`/`ADMIN_PASSWORD` only during `npm run seed:admin`.

**`client/.env.local`** (template `client/.env.example`): `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_CURRENCY` (must align with `STRIPE_CURRENCY`).

### 7.3 Third-Party Configuration Notes
- **Stripe:** webhook endpoint must be `https://<api-origin>/api/payments/webhook` subscribed to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`, `checkout.session.async_payment_failed`; `STRIPE_WEBHOOK_SECRET` from Stripe CLI/dashboard.
- **ImgBB:** `IMGBB_API_KEY`; env-key bug fixed in working tree and verified with mocked fetch (uncommitted; no live ImgBB upload check recorded).
- **Gemini:** `GEMINI_API_KEY` (server-only `x-goog-api-key` header) and optional `GEMINI_MODEL` (default `gemini-2.5-flash`). Local `server/.env` currently has an empty key, so live requests return generic `503` until a real key is supplied; tests stub the Gemini client.
- **Admin bootstrap:** `npm run seed:admin` must be run against a fresh database; public sign-up never grants `admin`.

### 7.4 Deployment Problems & Known Limitations
- Production origins must be kept aligned across `NEXT_PUBLIC_API_URL`, `CLIENT_URL`, `CORS_ORIGIN`, and `BETTER_AUTH_URL` for cookies and BetterAuth trusted origins.
- `server/.env` contains local development secrets and admin seed credentials; production must use a secret manager and disable/remove `ADMIN_PASSWORD` after seeding.
- `next.config.mjs` enables the experimental `agentUpgrade` setting, producing a build warning.
- No Docker/CI/CD/health-check or zero-downtime migration strategy is present.

---

## 8. Remaining Work

### A. Critical Missing Requirements
1. **Configure a live Gemini API key and verify live responses** — local `server/.env` has an empty `GEMINI_API_KEY`, so `/api/assistant/query` returns generic `503` until a real key is set; verify with a real approved listing and confirm model/model availability (`GEMINI_MODEL`).
2. **Commit the working-tree changes** — ImgBB hardening and the Gemini AI Shopping Assistant (implementation, UI, and 14 new tests) are uncommitted on top of `67888d3`.
3. **Deployment configuration & production environment** — no frontend/backend deployment manifests, documented host, or production origin alignment verified.
4. **Mirror HTTPS-only image URL validation client-side** — `client/src/components/listings/listing-form.jsx` still uses permissive `z.string().url()`; server-side `utils/schemas.js` is already hardened.

### B. Important Improvements
1. Atomic application review + user role update (transaction or compensating logic) and listing moderation audit fields (`reviewedBy`, `reviewedAt`, `rejectionReason`).
2. Rate limiting on auth, sign-up, search, `/api/assistant/query` (Gemini quota/cost control), and webhook endpoints; explicit JWT revocation/TTL policy for logout and bans.
3. Browser/E2E tests for critical flows (register → approve seller → create/approve listing → checkout → webhook → ship/deliver → review) and component tests for forms/guards.
4. Align `AGENTS.md` and `client/package.json` with current code: `SessionProvider` no longer refreshes on window focus/visibility (removed in `1441b69`), and the unused `cn` dependency remains in `client/package.json`.
5. Remove `agentUpgrade` experiment warning from `next.config.mjs` unless needed.
6. Document/verify Stripe BDT currency support and live webhook delivery; verify `SameSite`/`Secure` cookie behavior over HTTPS.
7. **Vercel deployment readiness:** `app.listen()` needs conditional guard for serverless; MongoDB connection needs global caching/reuse; Stripe webhook needs raw-body preservation (Vercel body parser config); 8MB JSON limit vs Vercel's 4.5MB default; in-memory rate limiter is per-instance (use Redis for production). No `vercel.json` exists yet.

### C. Optional Future Enhancements
- Richer analytics (time-series, conversion, category trends) and exportable reports.
- Messaging/notifications between buyers and sellers, email verification & password reset via BetterAuth.
- Image optimization/CDN, CSP headers, structured logging and observability.
- CI pipeline running both test suites and `npm run build` on every push.
- Seller profile/public storefront pages and advanced saved-search alerts.

---

## 9. Final Project Summary

**Completed from start to present:** 23 verified commits built a full-stack marketplace from a greenfield workspace: 7 Mongoose models; BetterAuth email/password + JWT auth with server-derived roles and RBAC; shadcn/ui Next.js frontend; public catalog with search/filter/sort/pagination and admin-managed categories; two seller-application paths with admin approval; seller listing CRUD with moderation and ImgBB upload UI; Stripe Checkout with signed webhooks, amount verification, idempotency, cancellation, and listing reservations; buyer/seller order fulfillment; reviews/ratings and wishlist; admin user management, ban/unban, and MongoDB-aggregated analytics. Post-audit working-tree changes added ImgBB security hardening and the Gemini AI Shopping Assistant (grounded in real MongoDB listings, with `/assistant` chat UI).

**Currently working (verified locally):** 77/77 backend tests pass (including 11 ImgBB and 7 assistant tests), 23/23 client helper tests pass, and the Next.js production build succeeds with 16 routes. All marketplace core flows are exercised against `mongodb-memory-server` with stubbed Stripe, ImgBB, and Gemini clients.

**Incomplete:** live `GEMINI_API_KEY` not configured (assistant returns generic `503` until set); ImgBB hardening and assistant implementation are uncommitted; no deployment configuration/production verification exists; listing moderation lacks reviewer audit fields.

**Known bugs and risks:** client-side listing form URL validator still accepts `javascript:`/`data:` (server rejects them); non-atomic application review/user sync; no rate limiting (including public `/api/assistant/query`); JWT revocation on logout/ban unverified; local `.env` holds development secrets; stale `AGENTS.md` note about session focus refresh.

**Recommended next development phase:** **Phase 11 — Finalize Integrations & Deploy:** configure a live Gemini key and verify grounded recommendations, add rate limiting (especially on the assistant endpoint), commit the ImgBB + assistant work, mirror HTTPS-only image validation client-side, then add deployment configuration with production origin/secret alignment.

---

## 10. Documentation Files

| File | Scope |
| --- | --- |
| `PROJECT_MASTER_DOCUMENTATION.md` | This document — overview, verified history, feature inventory, security audit, testing, deployment, remaining work, summary |
| `PROJECT_STATUS.md` | Preserved original phase log (Phases 1–10 + notes) with an appended audit addendum |
| `API_DOCUMENTATION.md` | All 52 explicit endpoints, auth/roles, request/response structures |
| `DATABASE_DOCUMENTATION.md` | 7 Mongoose models/collections, fields, refs, indexes, reservation & consistency rules |
| `README.md` | Existing setup, admin seeding, endpoint overview (unchanged) |
| `AGENTS.md` | Existing agent conventions (unchanged; see §8.B for staleness note) |
