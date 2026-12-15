# ADD MET Surface Technology — Website, Shop & Admin

Production website for **ADD MET Surface Technology**, Plot No. D-12, MIDC Shiroli, Kolhapur – 416122.

- **Public site:** 19 pages, a 3D hero, a brand intro animation, six verified surface treatments, industries, applications, and contact/quote forms.
- **E-commerce:** product catalogue with search, filters, variants and quote-only products, plus cart, checkout, Razorpay payments (verified on the server) and order history.
- **Admin dashboard:** one super-admin. Covers the enquiry CRM with CSV export, products, categories, orders, website content, contact details, and an audit log.

| Layer | Technology |
|---|---|
| Frontend | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, Framer Motion, GSAP, Three.js / React Three Fiber, Lucide |
| Backend | Supabase (PostgreSQL, Auth, Storage, Row Level Security) |
| Payments | Razorpay (Orders API + Checkout + webhooks) |
| Hosting | Vercel |

> **Status:** code complete and tested locally (see *Verification*). It is **not yet connected** to a Supabase project, a Razorpay account, GitHub or Vercel; those need the owner's accounts. Follow `docs/DEPLOYMENT.md`.

---

## Quick start (local)

```bash
npm install
cp .env.example .env.local     # fill in values — see docs/DEPLOYMENT.md
npm run dev                    # http://localhost:3000
```

The site runs **without** Supabase. Treatment and industry pages fall back to the verified content in `src/content/`. Forms, the shop and the admin then show a clear "not configured" state instead of failing silently.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js development, production build, and production server |
| `npm run lint` / `typecheck` | ESLint / TypeScript |
| `npm test` | Unit tests: money/GST maths, Razorpay signature checks, CSV escaping, upload sniffing, validation |
| `npm run test:db` | Starts a throwaway Postgres 16, applies all migrations and the seed, and runs the RLS/permission tests (needs Postgres installed locally) |
| `npm run seed:generate` | Regenerates `supabase/seed.sql` from `src/content/*` |

## Project structure

```
src/
  app/
    (site)/            public pages (home, about, treatments, products, cart, checkout, policies…)
    admin/             login + password reset; (panel)/ = protected dashboard
    api/               enquiries, checkout, payment verify, Razorpay webhook, admin CSV exports
    auth/              email-link callback, sign-out
  components/          brand, layout, hero (3D), motion, forms, shop, admin, legal, ui
  content/             VERIFIED company content (from ADD MET documents)
  lib/                 env, supabase clients, data access, auth guard, money, razorpay, validation, rate-limit, audit
  middleware.ts        session refresh + /admin redirect
supabase/
  migrations/          schema, RLS policies, storage buckets
  seed.sql             generated from src/content
tests/                 unit tests + database/RLS tests
public/brand, images   logo variants and company photographs
docs/                  DEPLOYMENT.md, CONTENT-STATUS.md
```

## Security model (summary)

- **RLS on every table.** Anonymous users can only *read* published content. No anonymous insert policies exist.
- Enquiries, orders and payments are written **only by server routes** using the service-role key, after validation, rate limiting and server-side repricing. The key is guarded by `server-only` and never reaches the browser.
- **Admin access** requires a Supabase session **and** a row in `admin_users`. A unique index limits this to one super-admin. `requireAdmin()` checks this on every admin page, action and export.
- **Payments:** the browser's success report is never trusted. The server checks the Razorpay HMAC signature **and** fetches the payment from Razorpay to compare order ID, currency and amount. Webhooks are signature-verified and idempotent (`webhook_events`). An order moves to `paid` through a conditional update, so duplicate events are no-ops. Repeat checkout submits reuse the order via an idempotency key.
- **Uploads:** 10 MB limit, real file-type sniffing (magic bytes), random server-chosen names, private bucket, and admin access through 10-minute signed URLs.
- **Spam protection:** honeypot field, minimum fill time, and a database-backed rate limit per hashed IP.
- Admin actions are written to the append-only `activity_logs` table. CSV exports neutralise spreadsheet formulas.
- Security headers: HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.

## Verification performed

| Check | Result |
|---|---|
| `next build` (type-check + lint) | ✅ passes; 58 routes |
| Unit tests (`npm test`) | ✅ 11/11 |
| Migrations + seed on Postgres 16, RLS tests (`npm run test:db`) | ✅ 24/24: anon/customer/admin isolation, no self-promotion to admin, single super-admin, order-total integrity, duplicate-order rejection, append-only audit log |
| Every public route at 1440 px and 390 px (Playwright) | ✅ correct HTTP status, no console errors, no horizontal overflow |
| Internal link crawl | ✅ 23 pages, 0 broken links |
| 3D hero in WebGL, static fallback, intro animation | ✅ checked visually |
| APIs without credentials | ✅ return clear 503s; the admin export returns 401 |

**Not yet tested (needs the owner's accounts):** real Supabase Auth login, Storage uploads, enquiry inserts against hosted Supabase, Razorpay sandbox payments and webhooks, and the Vercel deployment. `docs/DEPLOYMENT.md` → *Production testing* lists the exact checklist.
