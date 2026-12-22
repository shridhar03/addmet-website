# Deployment — Hostinger

The full site runs as a **Node.js website on Hostinger Premium** with a **Hostinger MySQL database**,
on **www.addmetsurfacetechnology.com** (the misspelled addmetsurfacetechnolgy.com, used until 22 December 2026, forwards to it).
Uploaded photos and enquiry attachments are stored on the Hostinger disk.
A static copy without the admin also builds for GitHub Pages (`npm run build:pages`).

## 1. Local development

```bash
npm install
cp .env.example .env.local      # fill in DB_* and APP_SECRET
npm run db:setup                # creates tables + starter content (safe to re-run)
npm run admin -- create you@example.com
npm run dev                     # http://localhost:3000/admin/login
```

Without `DB_*` the public pages still work from the verified content in `src/content/`.

## 2. Environment variables

| Name | What |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://www.addmetsurfacetechnology.com` (baked in at build time) |
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3306` on Hostinger |
| `DB_NAME` / `DB_USER` / `DB_PASSWORD` | from hPanel → Databases |
| `APP_SECRET` | random, ≥ 32 characters. Encrypts the 2FA secrets. Changing it means re-doing 2FA setup. |
| `UPLOAD_DIR` | optional, default `~/addmet-uploads` (outside the app folder so redeploys keep the files) |

Set them in hPanel → Websites → addmetsurfacetechnology.com → Node.js → Environment variables, and put the
same `DB_*` / `APP_SECRET` values in `~/domains/addmetsurfacetechnology.com/nodejs/.env.production` (or wherever the
app folder is) so the command-line tools below can reach the database over SSH. That file is git-ignored.

## 3. Database

`db/schema.sql` (tables) and `db/seed.sql` (starter services, industries, contact details; regenerate with
`npm run seed:generate`). `npm run db:setup` applies both; existing rows are never overwritten.

## 4. Admin account and 2FA

```bash
npm run admin -- create owner@addmet.example      # prints a one-time password
npm run admin -- reset-password owner@addmet.example
npm run admin -- reset-2fa owner@addmet.example   # if every 2FA phone is lost
npm run admin -- list
```

First sign-in at `/admin/login` asks to scan a QR code with Google Authenticator / Microsoft Authenticator / Authy.
Every later sign-in needs the password **and** the current 6-digit code. Then, in **Security & 2FA**, add a
backup phone and change the temporary password.

Security model:
- Passwords: scrypt hashes. 5 wrong passwords lock the account for 15 minutes; 20 failures per IP per 15 minutes are refused.
- 2FA: TOTP (RFC 6238), secrets encrypted with AES-256-GCM, a code can't be used twice, 5 wrong codes end the sign-in.
- Sessions: random token in an httpOnly, SameSite=Lax, Secure cookie; only its SHA-256 is stored. Password-only
  sessions last 10 minutes and can't open any admin page; full sessions last 12 hours.
  Changing the password signs out other browsers.
- Every admin page, server action, upload and export checks the session on the server (`requireAdmin()` / `assertAdmin()`).
- Uploads: 10 MB max, file type read from the bytes, random file names, path-traversal guarded. Enquiry attachments are admin-only.
- All SQL uses placeholders. Admin actions go to `activity_logs`.

## 5. Deploying on Hostinger

hPanel → Websites → addmetsurfacetechnology.com → Node.js: connect the GitHub repo `shridhar03/addmet-website`,
branch `main`, framework Next.js, build `npm run build`, start `npm start`, Node 20+.
Every push to `main` rebuilds the site. After the first deploy, run `npm run db:setup` and create the admin (section 4).

## 6. Production checklist

- [ ] `/admin` signed out → login page. Password only → still no admin pages.
- [ ] 2FA set up; sign out and back in with a code; a backup phone added.
- [ ] Add a service with photos and a before/after pair → it shows at `/products/<slug>` and in the menu.
- [ ] Remove a photo, save → it disappears from the site.
- [ ] Submit the contact form → the admin shows the new-enquiry card and chime within 15 seconds; Reply on WhatsApp works.
- [ ] CSV export opens in Excel.
- [ ] Submit `https://www.addmetsurfacetechnology.com/sitemap.xml` in Google Search Console.
