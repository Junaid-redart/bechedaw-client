# Bechedaw.com — Community Buy & Sell Marketplace

Bechedaw is a full-stack, role-based marketplace for buying and selling pre-owned goods. Buyers can find and evaluate local listings, sellers can manage approved inventory and sales, and administrators oversee seller applications, listings, transactions, and platform activity.

## Live project and repositories

- **Live website:** [https://bechedaw-client-lovat.vercel.app](https://bechedaw-client-lovat.vercel.app)
- **Backend API:** [https://bechedaw-api-x110.onrender.com](https://bechedaw-api-x110.onrender.com)
- **Client repository:** [Junaid-redart/bechedaw-client](https://github.com/Junaid-redart/bechedaw-client)
- **Server repository:** [Junaid-redart/bechedaw-server](https://github.com/Junaid-redart/bechedaw-server)

The client and server are separate Git repositories. The root project README is outside both repositories; this client README is the main assignment and submission guide. See [server/README.md](../server/README.md) for backend-specific routes, environment setup, and payment details.

## Roles and approval rules

- **Buyer (User):** Browse and search public listings, save items, place and track orders, use checkout, and review eligible delivered orders.
- **Seller:** Register as a seller or apply from an existing account. An administrator must approve the seller application before seller-only tools are available. Sellers can manage their listings and sales after approval. Listings remain subject to admin review before appearing in the public marketplace. Seller accounts can also use buyer features.
- **Admin:** Review seller applications and listings; manage users, sellers, categories, orders, reviews, and payment records; and view platform analytics.

Role and ownership checks are enforced by the backend. A protected page being visible or hidden in the client does not grant or remove API authorization.

## Features

- Responsive marketplace browsing with category pages, listing details, search, filters, sorting, and pagination.
- Buyer wishlist, order history, checkout, payment history, profile settings, and order-eligible reviews.
- Seller application status, inventory management, sales and purchase views, and seller analytics.
- Admin dashboards for seller applications, users, listings, categories, orders, reviews, and transactions.
- Moderation and approval workflow for sellers and public listings.
- Bechedaw Assistant for platform questions and product discovery using marketplace data. Gemini access is configured on the backend; live provider availability depends on server configuration.
- In-app notifications and loading, empty, validation, and error states.

Product listing photos use validated public HTTP(S) URLs; product image upload to owned storage is not implemented. Seller application documents use a separate authenticated backend upload and private storage flow.

Common signed-in client routes include `/dashboard/user/orders`, `/dashboard/user/payments`, `/dashboard/user/wishlist`, `/dashboard/user/reviews`, `/dashboard/user/assistant`, and `/dashboard/user/profile`. Approved sellers also use `/dashboard/seller/sales`, `/dashboard/seller/payments`, `/dashboard/seller/purchases`, and `/dashboard/seller/profile`. Admin tools are under `/dashboard/admin`.

## Technology stack and relevant npm packages

- **Client:** Next.js App Router, React, TypeScript, Tailwind CSS, Better Auth with the MongoDB adapter, and responsive dashboard components.
- **Server:** Express, TypeScript, MongoDB, Better Auth-compatible JWT verification, Stripe, and Google Gemini integration.
- **Client packages:** `next`, `react`, `react-dom`, `better-auth`, `mongodb`, `@base-ui/react`, `framer-motion`, `lucide-react`, `zod`, `tailwindcss`, `typescript`, and `eslint`.
- **Server packages:** `express`, `mongodb`, `better-auth`, `jose`, `stripe`, `@google/genai`, `zod`, `cors`, `helmet`, `express-rate-limit`, `typescript`, and `tsx`.

The package manifests contain the complete dependency lists and versions.

## Local installation and setup

Use Node.js 20.9 or newer and npm. Use a MongoDB database you control. Never configure local development or tests with production credentials or a production database.

The repositories can be checked out into sibling `client` and `server` directories:

```powershell
New-Item -ItemType Directory Bechedaw
Set-Location .\Bechedaw
git clone https://github.com/Junaid-redart/bechedaw-client.git client
git clone https://github.com/Junaid-redart/bechedaw-server.git server
```

Create private environment files from the templates. Do not add populated environment files to Git:

```powershell
Set-Location .\server
Copy-Item .env.example .env
npm install
```

Set the server variable names listed below for the dedicated local database and any local integrations you intend to use. Start the API in this terminal:

```powershell
npm run dev
```

In a second terminal, configure and start the client:

```powershell
Set-Location .\Bechedaw\client
Copy-Item .env.example .env.local
npm install
npm run dev
```

Set the client variable names listed below. Open `http://localhost:3000`. The API health endpoints are `/api/health` and `/api/health/ready` on the configured API port; the local default is `4000`. The ready endpoint requires MongoDB connectivity. Better Auth and the Express API must use the same intended database settings.

## Environment variable names

Variable names only are listed here. Store values in ignored private local files or the appropriate host configuration. Do not place server secrets in client-exposed `NEXT_PUBLIC_*` variables.

**Client (`client/.env.local`, from `client/.env.example`):**

- `NEXT_PUBLIC_API_BASE_URL`
- `BETTER_AUTH_URL`
- `BETTER_AUTH_SECRET`
- `MONGODB_URI`
- `MONGODB_DB_NAME`

The Next.js server uses MongoDB for Better Auth, so the server-side MongoDB and auth variables are required by that part of the client application. `NEXT_PUBLIC_API_BASE_URL` is the API endpoint setting, not an API secret.

**Server (`server/.env`, from `server/.env.example`):**

- `PORT`
- `CLIENT_ORIGIN`
- `MONGODB_URI`
- `MONGODB_DB_NAME`
- `BETTER_AUTH_JWKS_URL`
- `BETTER_AUTH_ISSUER`
- `BETTER_AUTH_AUDIENCE`
- `SELLER_DOCUMENT_ENCRYPTION_KEY`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `GEMINI_API_KEY`
- `GEMINI_MODEL`

Stripe and Gemini settings are provider-specific. Keep their secrets on the server; use Stripe Test Mode for evaluation. Do not copy environment values into this README, source files, or public logs.

## Verified package commands

Run each command from the indicated repository directory. The commands below match the current `package.json` scripts. The client does not define a `typecheck` script; its direct TypeScript check is shown separately.

| Repository | Command | Purpose |
| --- | --- | --- |
| Client | `npm run dev` | Start the Next.js development server. |
| Client | `npm run build` | Create the production build. |
| Client | `npm start` | Serve a previously created production build. |
| Client | `npm run lint` | Run ESLint. |
| Client | `npm test` | Run the client test files selected by the package script. |
| Client | `npx tsc --noEmit -p tsconfig.json` | Run TypeScript directly; this is not a package script. |
| Server | `npm run dev` | Start the API in watch mode. |
| Server | `npm run build` | Compile the server TypeScript. |
| Server | `npm start` | Start the compiled API. |
| Server | `npm run typecheck` | Run the TypeScript no-emit check. |
| Server | `npm test` | Build and run the server Node test suite. Any database integration test must use a dedicated isolated test database, never production or shared data. |
| Server | `npm run test:integration` | Build and run the order integration test against its configured database. Use only a disposable isolated test database. |

The client also defines `npm run auth:create-admin` for local administrator bootstrap. It is not an examiner-account workflow; use it only with a dedicated local database, never production or shared data.

For that local-only bootstrap, the client script accepts `ADMIN_BOOTSTRAP_NAME`, `ADMIN_BOOTSTRAP_EMAIL`, and `ADMIN_BOOTSTRAP_PASSWORD` in the current process environment. The documented utility refuses to run when an administrator already exists; it may create an administrator or promote an existing active buyer after verifying that buyer's password. Set values privately, do not save them in a project file or shell history, and clear the process variables after running the command. Never use this utility against production or a shared database.

## Evaluation accounts

No dedicated Buyer, Seller, or Admin evaluation credentials are documented in the project files. Do not use production administrator credentials or assume an existing production account is an evaluation account. The project owner must privately provide or provision dedicated evaluation accounts in an authorized evaluation environment before replacing these placeholders.

| Role | Evaluation email | Evaluation password | Access note |
| --- | --- | --- | --- |
| Buyer | `[owner to provide privately]` | `[owner to provide privately]` | Use normal registration/sign-in and buyer features. |
| Seller | `[owner to provide privately]` | `[owner to provide privately]` | Seller application and admin approval are required before seller tools are available. Listing approval is required before public display. |
| Admin | `[owner to provide privately]` | `[owner to provide privately]` | Use a dedicated evaluation admin account, never production administrator credentials. |

## Submission notes

- The assignment submission asks for an Admin email and password, live site, and GitHub repositories. Admin evaluation credentials are not safely documented, so those credential fields remain placeholders pending owner input.
- Public route availability does not by itself verify authenticated role workflows, provider configuration, or the exact source revision deployed by the hosts. Confirm those separately before submission.
- The original `Assignment-10_CAT_0004-MS.pdf` was not available in the project workspace during this README update. The available extracted assignment text was used as a reference; compare the final guide against the original PDF before submission.
