# VoidWears

A clothing storefront with vendor-stock-check order flow, refunds, and a lightweight support
inbox, built with Next.js (App Router), Prisma/Postgres, Tailwind CSS and NextAuth.

## Stack

- **Framework:** Next.js 14 (App Router), React 18, TypeScript
- **Database:** PostgreSQL via Prisma ORM
- **Styling:** Tailwind CSS
- **Customer auth:** NextAuth (Credentials provider, JWT sessions)
- **Admin auth:** a separate signed-cookie session (`src/lib/admin-session.ts`) — admins are
  just `User` rows with `isAdmin = true`, there's no public admin signup
- **Image storage:** Vercel Blob (swappable — see below)
- **Payments:** Paystack, Flutterwave or Stripe, selected via `PAYMENT_PROVIDER`

## Project layout (high level)

- `src/app` — pages: storefront (`/`, `/shop`, `/product/[clothesId]`, `/cart`, `/checkout`,
  `/account`, `/support`) and the admin console (`/admin/*`)
- `src/actions` — server actions (`'use server'`), one file per domain (catalog, orders,
  refunds, support, checkout, auth)
- `src/lib` — framework-agnostic helpers: Prisma client, NextAuth config, admin session,
  payment provider abstraction, image storage abstraction
- `prisma/schema.prisma` — data model
- `prisma/seed.ts` — demo data (one admin user + sample products)

## Environment variables

Copy `.env.example` to `.env` and fill in the values. Full reference:

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | Postgres connection string |
| `NEXTAUTH_SECRET` | Yes | Signs customer session JWTs |
| `NEXTAUTH_URL` | Yes | Public base URL, used to build payment redirect URLs |
| `ADMIN_SESSION_SECRET` | Recommended | Signs the `/admin` cookie session; falls back to `NEXTAUTH_SECRET` if unset |
| `BLOB_READ_WRITE_TOKEN` | For image uploads | Vercel Blob store token |
| `PAYMENT_PROVIDER` | Yes | `paystack` \| `flutterwave` \| `stripe` — which provider is active |
| `PAYSTACK_SECRET_KEY` | If using Paystack | Paystack secret key |
| `FLUTTERWAVE_SECRET_KEY` | If using Flutterwave | Flutterwave secret key |
| `FLUTTERWAVE_SECRET_HASH` | If using Flutterwave | Webhook verification hash you set in the Flutterwave dashboard |
| `STRIPE_SECRET_KEY` | If using Stripe | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | If using Stripe | Stripe webhook signing secret |

## Database setup

Any Postgres works; two easy managed options:

### Option A — Vercel Postgres / Neon

1. In the Vercel dashboard: **Storage → Create Database → Postgres** (this is Neon-backed),
   or create a database directly at [neon.tech](https://neon.tech).
2. Copy the connection string it gives you (use the **pooled** connection string if offered)
   into `DATABASE_URL`.

### Option B — Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. **Project Settings → Database → Connection string → URI**. Use the "Connection pooling"
   string for serverless/Vercel deployments (port `6543`, `?pgbouncer=true`), and the direct
   (port `5432`) string for running migrations locally.
3. Put that into `DATABASE_URL`.

### Migrate + seed

```bash
npm install
npx prisma generate
npx prisma migrate dev --name init   # local dev: creates tables
# or, in CI/production:
npx prisma migrate deploy

npm run prisma:seed                  # creates the admin user + demo products
```

The seed script is idempotent (`upsert`-based), so re-running it is safe.

## Admin login

After seeding:

- URL: `/admin/login`
- Email: `admin@voidwears.com`
- Password: `Admin123!`

**Change this password (or create a new admin and delete this one) before going to
production** — it's a well-known demo credential.

## Image storage

Product and avatar images go through the single abstraction in `src/lib/storage.ts`. Today
it uploads to **Vercel Blob**. To switch to **Supabase Storage** instead:

1. `npm install @supabase/supabase-js`
2. Replace the body of `uploadImage()` in `src/lib/storage.ts` with a Supabase
   `storage.from(bucket).upload(...)` call, returning the public URL from
   `getPublicUrl()`.
3. Swap `BLOB_READ_WRITE_TOKEN` for whatever Supabase env vars you use
   (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, etc.) in `.env` / `.env.example`.
4. Add the Supabase storage hostname (already present: `*.supabase.co`) to
   `next.config.mjs` → `images.remotePatterns` if it differs.

Nothing else in the app imports Vercel Blob directly, so this is a one-file change.

## Payment providers

Pick one with `PAYMENT_PROVIDER` and configure its secret key(s) above. Each provider's
webhook must point at:

```
https://<your-domain>/api/webhook/<provider>
```

i.e. exactly one of:

- `https://<your-domain>/api/webhook/paystack`
- `https://<your-domain>/api/webhook/flutterwave`
- `https://<your-domain>/api/webhook/stripe`

Provider-specific setup:

- **Paystack** — Dashboard → Settings → API Keys & Webhooks → set the webhook URL above.
  Signature is verified via the `x-paystack-signature` header using `PAYSTACK_SECRET_KEY`.
- **Flutterwave** — Dashboard → Settings → Webhooks → set the URL above, and set a
  "Secret Hash" there that matches `FLUTTERWAVE_SECRET_HASH`. Signature is verified via the
  `verif-hash` header.
- **Stripe** — Dashboard → Developers → Webhooks → Add endpoint → the URL above, listening
  for `checkout.session.completed`. Copy the endpoint's signing secret into
  `STRIPE_WEBHOOK_SECRET`.

The webhook handler (`src/app/api/webhook/[provider]/route.ts`) verifies the signature,
decrements stock for every order item inside one transaction, and moves the order to
`pending_vendor_check` — or auto-raises a refund if stock can't be reserved (e.g. a race
with another buyer).

## Order lifecycle

```
awaiting_payment → (webhook: paid)  → pending_vendor_check
                 → (webhook: failed) → payment_failed

pending_vendor_check → (admin approves)         → approved → (admin) → completed
                     → (admin marks unavailable) → rejected          (+ Refund created)
                     → (admin rejects some items) → partially_refunded (+ Refund per item)
```

Admin actions live in `src/actions/admin-orders.ts` and are surfaced at `/admin/orders`
(tabbed by status) and `/admin/refunds` (tracks `actualPaymentMade` vs. `refundAmountDue`
and payout status per refund).

## Support inbox

Customers chat at `/support`; admins reply/close/block at `/admin/support`. Transport is
simple polling (`GET /api/support/[ticketId]` every ~4s) rather than a websocket — see the
comment in that route for why. A `blocked` ticket is rejected server-side in
`sendCustomerMessage` (`src/actions/support.ts`), not just hidden in the UI.

## Deploying to Vercel

1. Push this repo to GitHub/GitLab/Bitbucket and import it in the Vercel dashboard.
2. Set every variable from the table above in **Project Settings → Environment Variables**
   (for both Production and Preview, if you want preview deploys to work).
3. Build command / install command can stay at Vercel's Next.js defaults; `postinstall`
   already runs `prisma generate`.
4. Run migrations against your production database once, from your machine or CI:
   ```bash
   DATABASE_URL="<production-url>" npx prisma migrate deploy
   DATABASE_URL="<production-url>" npm run prisma:seed   # optional, for demo data
   ```
5. Deploy. Then point each payment provider's webhook at
   `https://<your-vercel-domain>/api/webhook/<provider>` as above.

## Local development

```bash
npm install
cp .env.example .env   # then fill in DATABASE_URL at minimum
npx prisma generate
npx prisma migrate dev
npm run prisma:seed
npm run dev
```

Without `BLOB_READ_WRITE_TOKEN` or a payment provider key set, the storefront and admin
product forms still render — only the image-upload and checkout-initiation actions will
return a clear "not configured" error until you add those keys.
