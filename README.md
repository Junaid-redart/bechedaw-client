# Bechedaw Client

The client is the public and authenticated web application for Bechedaw.com, a community marketplace for buying and selling pre-owned goods.

The client is a responsive Next.js App Router application using TypeScript, Tailwind CSS, a shadcn/ui setup, Lucide icons, and Framer Motion.

## Project layout

- `src/app/` contains public routes, the role-protected dashboard pages, and the BetterAuth API handler.
- `src/components/auth/`, `src/components/layout/`, and `src/components/marketplace/` contain reusable forms, site chrome, dashboards, and workflows.
- `src/lib/` contains auth/session helpers, typed API clients, and shared domain types.
- `tests/` contains client-side/server-route validation tests; `public/` contains static assets.
- `.env.example` is the placeholder template; never replace it with populated values in source control.

## Project status

- **Live URL:** https://bechedaw-client-lovat.vercel.app. Existing production deployment reports Ready; unauthenticated public pages return HTTP 200. Better Auth endpoints return 200, and unauthenticated protected dashboard routes redirect to `/login` with HTTP 307.
- **Backend API:** https://bechedaw-api-x110.onrender.com. Its health and readiness endpoints returned HTTP 200 and reported MongoDB connected on 2026-12-29.
- **Test credentials:** None configured. Admin setup is local and operator-controlled; no credentials are checked in.
- **Git/commit history:** Client `main` has 16 commits at `5f2a1bb0c401c8b9b81da092d04b4fb288200541`, synchronized with `origin/main`. Seven commits are substantive implementation/import work; the PDF requires at least 20 meaningful client commits, so this requirement remains unmet.
- **Implemented:** Responsive public layout; BetterAuth registration/login/logout/session integration; buyer/seller role selection and protected pages; seller application status; browse/category/detail pages; seller listing management; admin category/listing/order/review/user/seller moderation; server-backed search; buyer wishlist, orders, in-app order notifications, Stripe checkout handoff, buyer/seller payment history, admin transaction management/refunds, buyer/seller/admin dashboards, analytics, Gemini shopping assistant, and profile settings. Earlier authenticated marketplace workflows were verified against MongoDB Atlas; Stripe Test Mode checkout, webhook, and refund flows were externally verified.
- **Locally verified (2026-12-29):** Client tests (14 passed), ESLint, standalone TypeScript check, and production build passed. The API helper now handles non-JSON responses without throwing a JSON parse error. Public homepage, Better Auth JWKS/session returned HTTP 200; unauthenticated assistant dashboard redirected with HTTP 307.
- **Pending:** No authenticated role account was available for a live assistant success or signed-in buyer/seller/admin workflow. User reports `GEMINI_API_KEY` is present in Render; its value was not inspected. Google currently documents `gemini-helium` as stable and supporting structured output, but live generation is not verified. Exact latest Vercel deployment status/source SHA and signed-in responsive visuals remain unverified. Earlier Stripe Test Mode and isolated GridFS verification are documented in prior project records; no payment was run in this pass.

## Local development

```powershell
Copy-Item .env.example .env.local
npm install
npm run dev
```

Configure `NEXT_PUBLIC_API_BASE_URL`, `BETTER_AUTH_URL`, a private random `BETTER_AUTH_SECRET` (minimum 32 characters), and the same `MONGODB_URI`/`MONGODB_DB_NAME` used by the API. BetterAuth and the API must connect to the same database. `NEXT_PUBLIC_API_BASE_URL` is an endpoint, not a credential. Run MongoDB and the server separately; see `../server/README.md`.

The client environment template uses placeholder values only. Configure `NEXT_PUBLIC_API_BASE_URL` for the API endpoint, `BETTER_AUTH_URL` for the client origin, and the server-side `BETTER_AUTH_SECRET`, `MONGODB_URI`, and `MONGODB_DB_NAME` for BetterAuth. The Next.js server uses MongoDB directly for BetterAuth; it cannot be omitted from the Vercel server environment in the current architecture. Those secrets/settings must never use a `NEXT_PUBLIC_` prefix. Do not place Stripe or Gemini credentials in the client environment.

From the project root, `.\scripts\configure-atlas.ps1` can securely prompt for an Atlas URI, ping it before writing configuration, generate local secrets, and create both ignored env files. It refuses to overwrite existing env files.

Generate secrets locally (do not paste the output into source control):

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

### Initial administrator

The bootstrap command creates an administrator only from an operator-supplied account/password or promotes an existing active buyer after verifying that buyer's password. It refuses to run when an administrator already exists and clears the bootstrap session. Set the values only in the current PowerShell process; do not write them to a committed file:

```powershell
$env:ADMIN_BOOTSTRAP_NAME = Read-Host "Administrator name"
$env:ADMIN_BOOTSTRAP_EMAIL = Read-Host "Administrator email"
$securePassword = Read-Host -AsSecureString "Administrator password"
$env:ADMIN_BOOTSTRAP_PASSWORD = [System.Net.NetworkCredential]::new("", $securePassword).Password
npm run auth:create-admin
Remove-Item Env:ADMIN_BOOTSTRAP_NAME, Env:ADMIN_BOOTSTRAP_EMAIL, Env:ADMIN_BOOTSTRAP_PASSWORD
```

Run this in `client/` with MongoDB running and `.env.local` configured. The command needs BetterAuth/MongoDB settings from `.env.local`. It does not create GitHub repositories or deploy anything.

## Available commands

- `npm run dev` — local Next.js development server.
- `npm run build` — production build.
- `npm run start` — serve the production build.
- `npm run lint` — run ESLint.
- `npm test` — run registration route validation tests.
- `npm run auth:create-admin` — securely create/promote the initial administrator.

Buyer workflows use `/dashboard/user/orders`, `/dashboard/user/payments`, `/dashboard/user/wishlist`, `/dashboard/user/reviews`, `/dashboard/user/assistant`, and `/dashboard/user/profile`. Approved sellers manage sales at `/dashboard/seller/sales`, payment history at `/dashboard/seller/payments`, purchases at `/dashboard/seller/purchases`, and business details at `/dashboard/seller/profile`. Admin dashboards and management tools are under `/dashboard/admin`, including order/user search, status and date filters, complete order details, and full refunds through the existing test-mode payment workflow. Admin analytics and orders are fetched from role-protected API routes. Orders reserve one approved listing at a time; the backend enforces ownership and lifecycle transitions. Stripe and Gemini secrets remain server-only, and payment success is shown only after a verified webhook updates the order.

Seller applications upload PDF/JPG/PNG identity documents (5 MB maximum) to an authenticated API that validates file signatures and encrypts bytes before storing them in private MongoDB GridFS. Only administrators can download an application document through a no-store, authorization-checked endpoint. The complete GridFS flow was verified against the isolated test database through authenticated API requests, and temporary accounts/files were cleaned up. Product listing images currently use validated HTTP(S) URLs; upload/storage is not implemented. Authenticated pages and marketplace data require a live MongoDB database at runtime; they intentionally do not show fake success when storage is unavailable. The admin bootstrap was tested with temporary local credentials; those accounts were removed, and no demo credentials are configured.

No demo account is configured. The frontend is publicly available at https://bechedaw-client-lovat.vercel.app; public routes and unauthenticated protected-route redirects were verified on 2026-12-29. The Render backend health/readiness and CORS from the Vercel origin were also verified. Signed-in role workflows need safe operator-provided test accounts. Do not share real account credentials in documentation.

## Deployment and submission status

Seller inventory uses backend pagination and exposes page controls so listings beyond the first page remain reachable. Each row includes its creation date alongside price, status, and view count. Admin transaction search uses server-side status/search/pagination filters; rows open details through the existing admin-only payment detail endpoint and include retry states. The test-mode refund action continues to use the authenticated API client. The client suite covers seller inventory query/date handling, transaction query construction, and detail presentation.

Client repository: https://github.com/Junaid-redart/bechedaw-client. Server repository: https://github.com/Junaid-redart/bechedaw-server. The current client `main` count and exact revision are recorded in the root project README and requirements checklist; the assignment's 20 meaningful client commit requirement remains unmet. The existing Vercel project is connected to this repo on branch `main`, root `.`, Node 22, build `npm run build`; its last independently checked deployment was Ready at https://bechedaw-client-lovat.vercel.app. Public routes returned 200, Better Auth public endpoints returned 200, unauthenticated protected routes redirected to login, and the CORS-enabled backend categories GET returned 200 from the production origin. Valid-account role workflows still need approved test credentials. Do not reuse isolated-test data or local secrets. Admin access requires an operator-provisioned account; no admin email or password is embedded here.

Seller inventory uses backend pagination and exposes page controls so listings beyond the first page remain reachable. Each row includes its creation date alongside price, status, and view count. Admin transaction rows open details through the existing admin-only payment detail endpoint and include retry states; the transaction summary filter and test-mode refund action continue to use the authenticated API client. The client suite covers seller inventory query/date handling and transaction detail presentation.

## Key npm packages

- `next`, `react`, `react-dom`, `typescript`
- `tailwindcss`, `@tailwindcss/turbopack`
- `@base-ui/react`, `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css`
- `framer-motion`, `lucide-react`, `better-auth`, `mongodb`, `zod`, `dotenv`
- `eslint`, `eslint-config-next`
