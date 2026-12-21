# Deployment Guide — ADD MET Surface Technology

Follow these steps in order. Each step that needs an account says whose account it is.

---

## 1. Local installation

Requires Node.js 20.9+ and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

## 2. Environment variables

| Variable | Where it comes from | Exposed to browser? |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Your domain, e.g. `https://www.addmetsurfacetechnolgy.com` | yes (harmless) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | yes (public by design) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → `anon` key | yes (public by design; protected by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → `service_role` | **NO — server only** |
| `RATE_LIMIT_SALT` | Any long random string (`openssl rand -hex 32`) | no |
| `RAZORPAY_KEY_ID` | Razorpay Dashboard → Settings → API Keys | sent to the browser only at checkout (public by design) |
| `RAZORPAY_KEY_SECRET` | same | **NO** |
| `RAZORPAY_WEBHOOK_SECRET` | Chosen by you when creating the webhook (step 6) | **NO** |
| `PAYMENTS_ENABLED` | `false` until business details and keys are verified | no |

Never commit `.env.local`; `.gitignore` already excludes it.

## 3. Supabase project setup (ADD MET's Supabase account)

1. Create a project at <https://supabase.com>, region **Mumbai (ap-south-1)**.
2. **Apply the migrations.** Use either method:
   - **CLI:**
     ```bash
     npx supabase login
     npx supabase link --project-ref <your-ref>
     npx supabase db push              # applies supabase/migrations/*
     psql "<connection string>" -f supabase/seed.sql
     ```
   - **Dashboard:** SQL Editor → paste and run each file in `supabase/migrations/` in name order, then `supabase/seed.sql`.
3. **Auth settings** (Authentication → URL Configuration):
   - Site URL: `https://www.addmetsurfacetechnolgy.com`
   - Redirect URLs: `https://www.addmetsurfacetechnolgy.com/auth/callback`, plus `http://localhost:3000/auth/callback` for development.
   - Authentication → Providers → Email: keep enabled with **Confirm email** on. Customers sign in by email link to see their order history.
   - Set the minimum password length to **12**.
   - For reliable delivery, configure custom SMTP (Authentication → Emails) with a domain mailbox. The built-in sender is rate-limited.

## 4. Super-admin provisioning

There is exactly one super-admin. No credentials are stored in code.

1. Supabase → Authentication → Users → **Add user** → enter ADD MET's admin email and a strong password, with "Auto confirm" ticked.
2. SQL Editor:
   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'admin@your-domain.in';
   ```
3. Sign in at `/admin/login`. The first sign-in asks you to scan a QR code with an authenticator app
   (Google Authenticator, Microsoft Authenticator or Authy). Every later sign-in needs the 6-digit code.
4. In the admin panel open **Security & 2FA** and add a second phone as a backup device.

If every 2FA phone is lost, a developer can reset it in Supabase → Authentication → Users → (admin) → remove the MFA factor; the next sign-in sets it up again.

A unique index blocks a second super-admin. To transfer the role, `delete from public.admin_users;` and insert the new user.

## 5. Storage buckets

The migration `…_storage.sql` creates both buckets and their policies:

| Bucket | Public | Used for |
|---|---|---|
| `public-assets` | read: everyone · write: admin only | product images, datasheets, certificates, gallery |
| `enquiry-attachments` | **private** · read: admin only (10-minute signed links) | files customers attach to enquiries |

Check under Storage that both exist. The 10 MB file limit and MIME allow-lists are set on the buckets.

## 6. Payment gateway (ADD MET's Razorpay account)

Live payments stay **off** until all of the following are true:
- Razorpay KYC and business verification are complete (GSTIN 27EXAPK7553M1ZX).
- The policy pages (`/privacy-policy`, `/terms`, `/shipping-returns`) have been reviewed and their **[to be confirmed]** items filled in. Razorpay requires these.
- Sandbox tests pass (step 10).

Setup:
1. Razorpay Dashboard → **Test mode** → Settings → API Keys → generate. Put the values in `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`.
2. Settings → **Payment capture → Automatic**. Verification accepts `authorized` payments only with auto-capture on; the webhook then confirms the capture.
3. Settings → Webhooks → Add:
   - URL: `https://www.addmetsurfacetechnolgy.com/api/webhooks/razorpay`
   - Secret: a random string → `RAZORPAY_WEBHOOK_SECRET`
   - Events: `payment.captured`, `payment.failed`, `order.paid`
4. Set `PAYMENTS_ENABLED=true` in the environment where you are testing.
5. After sandbox sign-off, generate **Live** keys, create a **Live** webhook, and swap the values in Vercel's Production environment.

When `PAYMENTS_ENABLED` is not `true`, checkout turns the cart into a quotation request instead.

## 7. GitHub (ADD MET's GitHub account)

```bash
git remote add origin https://github.com/<org>/addmet-website.git
git push -u origin main
```

Use a **private** repository. Suggested branch protection on `main`: require a pull request and a passing Vercel preview.

## 8. Hostinger deployment (current host)

The site runs as a **Node.js website** on Hostinger Premium, domain **www.addmetsurfacetechnolgy.com**
(the registered spelling, without the second "o"). The admin panel, enquiry API and live enquiry alerts
need this server build; the GitHub Pages copy is static and has none of them.

- Build command `npm run build`, start command `npm start`, Node 20+.
- Environment variables (hPanel → Websites → Node.js → Environment variables): everything in section 2, with
  `NEXT_PUBLIC_SITE_URL=https://www.addmetsurfacetechnolgy.com`. `NEXT_PUBLIC_*` values are baked in at build
  time, so redeploy after changing them.
- In Supabase → Authentication → URL Configuration set the Site URL and redirect URL to this domain.
- Live enquiry alerts use Supabase Realtime; the last migration adds `enquiries` to the realtime publication.

## 8b. Vercel deployment (alternative)

1. Vercel → Add New → Project → import the GitHub repository. The framework is detected as Next.js.
2. Settings → Environment Variables: add every variable from step 2.
   - **Production:** live keys (when ready) and `NEXT_PUBLIC_SITE_URL=https://www.addmetsurfacetechnolgy.com`.
   - **Preview:** Razorpay **test** keys. Use a separate Supabase project if you want to keep test data apart.
3. Deploy. From then on, every push to `main` deploys to production and every pull request gets a preview URL.
4. Settings → Functions: keep the default **Node.js** runtime; the payment routes need Node crypto.

## 9. Domain connection

1. Vercel → Project → Settings → Domains → add `addmet.in` and `www.addmet.in`.
2. At the domain registrar, create the DNS records Vercel shows: an **A** record for the apex domain and a **CNAME** for `www`.
3. Choose `www.addmet.in` as primary (the apex redirects to it). HTTPS is issued automatically.
4. Update `NEXT_PUBLIC_SITE_URL`, the Supabase Site URL and redirect URLs, and the Razorpay webhook URL to the final domain, then redeploy.
5. Submit `https://www.addmetsurfacetechnolgy.com/sitemap.xml` in Google Search Console.

## 10. Production testing checklist

Run on the preview deployment with **test** keys, then again on production.

**Enquiries**
- [ ] Contact form submits; reference shown; row appears in Admin → Enquiries.
- [ ] Attachment (PDF) uploads; admin can open it; a renamed `.exe` → `.pdf` is rejected.
- [ ] Six quick submissions from one IP → the sixth gets a "too many submissions" message.
- [ ] Status change and internal note are saved and appear in Admin → Activity log.
- [ ] CSV export opens correctly in Excel.

**Admin security**
- [ ] `/admin` while signed out → redirected to login.
- [ ] A normal (non-admin) user signing in at `/admin/login` → "no admin access".
- [ ] Password reset email arrives and the link sets a new password.

**Shop & payments (Razorpay test mode)**
- [ ] Create a category and a **published fixed-price** product with an image; it appears at `/products`.
- [ ] Add to cart → checkout → pay with Razorpay test card `4111 1111 1111 1111` (any future expiry, any CVV) → confirmation shows **paid**.
- [ ] Admin → Orders shows the order with a captured payment marked *signature verified*.
- [ ] Failed test payment → order shows `payment_failed`; retrying from checkout works.
- [ ] Closing the payment window and paying again does **not** create a second order.
- [ ] Changing a price in the admin while an item sits in the cart → checkout charges the **new** server price.
- [ ] Razorpay Dashboard → Webhooks shows successful (200) deliveries.
- [ ] Order history: sign in at `/account` with the checkout email → the order is listed.

**Quality**
- [ ] Lighthouse (mobile) on `/` and a treatment page: Performance ≥ 85, Accessibility ≥ 95, SEO 100.
- [ ] Real devices: an Android mid-range phone, an iPhone, and a tablet (3D hero, menu, forms).
