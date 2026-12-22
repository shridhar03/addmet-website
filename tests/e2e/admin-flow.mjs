/**
 * End-to-end browser test of the admin panel against a running server and a test database.
 * Needs: an admin owner@example.com with password Test-password-123 and no 2FA yet, playwright-core, Chrome.
 *   npm i --no-save playwright-core && mkdir -p /tmp/addmet-shots && node --experimental-strip-types tests/e2e/admin-flow.mjs
 */
import { chromium } from "playwright-core";
import { existsSync, readdirSync } from "node:fs";
import { verifyTotp, hotp, base32Decode, currentStep } from "../../src/lib/auth/totp.ts";

const B = process.env.BASE_URL || "http://localhost:3100", IMG = new URL("../../public/images", import.meta.url).pathname;
const code = (secret, offset = 0) => hotp(base32Decode(secret), currentStep() + offset);
const log = (...a) => console.log("•", ...a);
const files = () => { const out = []; const walk = (d) => existsSync(d) && readdirSync(d, { withFileTypes: true }).forEach((e) => e.isDirectory() ? walk(`${d}/${e.name}`) : out.push(`${d}/${e.name}`)); walk(`${process.env.UPLOAD_DIR || "/tmp/addmet-uploads"}/public`); return out; };

const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
await ctx.grantPermissions(["notifications"], { origin: B });
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));

await page.goto(`${B}/admin/content/services`);
log("redirected to", new URL(page.url()).pathname + new URL(page.url()).search);

await page.fill("#email", "owner@example.com"); await page.fill("#password", "wrong-password-xx"); await page.click("button:has-text('Sign in')");
await page.waitForSelector("text=Invalid email or password"); log("wrong password rejected");

await page.fill("#email", "owner@example.com"); await page.fill("#password", "Test-password-123"); await page.click("button:has-text('Sign in')");
await page.waitForSelector("text=Set up two-factor authentication");
const secret = (await page.textContent("code")).replace(/\s/g, "");
await page.screenshot({ path: "/tmp/addmet-shots/01-2fa-setup.png" });
log("2FA setup shown, secret length", secret.length);

// direct access to admin before code must still fail
const p2 = await ctx.newPage(); await p2.goto(`${B}/admin`); log("admin before 2FA code ->", new URL(p2.url()).pathname); await p2.close();

await page.fill("#code", "000000"); await page.click("button:has-text('Turn on 2FA')");
await page.waitForSelector("text=That code didn't work"); log("wrong code rejected, QR still visible:", await page.isVisible("img[alt^='QR']"));
await page.fill("#code", code(secret)); await page.click("button:has-text('Turn on 2FA')");
await page.waitForURL(/\/admin\/content\/services$/); log("signed in ->", new URL(page.url()).pathname);

// new service with photos + before/after
await page.goto(`${B}/admin/content/services/new`);
await page.fill("#f-name", "Hard Chrome Plating"); await page.fill("#f-slug", "hard-chrome-plating");
await page.fill("#f-short", "Wear-resistant hard chrome for rollers and shafts.");
await page.setInputFiles("input[type=file][multiple]", [`${IMG}/en-carbide-housings.webp`, `${IMG}/black-en-wall-panel.webp`]);
await page.waitForFunction(() => document.querySelectorAll("input[name='images.path']").length === 2, null, { timeout: 15000 });
const singles = page.locator("fieldset input[type=file]");
await singles.nth(0).setInputFiles(`${IMG}/before/mould-cavity-coated.webp`);
await page.waitForFunction(() => document.querySelector("input[name='before_after.before']")?.value, null, { timeout: 15000 });
await singles.nth(1).setInputFiles(`${IMG}/mould-cavity-coated.webp`);
await page.waitForFunction(() => document.querySelector("input[name='before_after.after']")?.value, null, { timeout: 15000 });
await page.fill("textarea[name='properties']", "Very hard\nLow friction");
await page.screenshot({ path: "/tmp/addmet-shots/02-new-service.png", fullPage: true });
await page.click("button:has-text('Save')");
await page.waitForURL(/\/admin\/content\/services\?saved=1/);
log("service saved; files on disk:", files().length);
await page.screenshot({ path: "/tmp/addmet-shots/03-services-list.png" });

const pub = await ctx.newPage();
const r = await pub.goto(`${B}/products/hard-chrome-plating`);
log("public product page", r.status(), "images from /media:", await pub.locator("img[src*='media']").count());
await pub.goto(`${B}/products`); log("listed on /products:", await pub.locator("text=Hard Chrome Plating").count() > 0);
await pub.close();

// remove one photo and save -> file deleted
await page.click("a:has-text('Hard Chrome Plating')");
await page.waitForSelector("button[aria-label='Remove image']");
await page.locator("button[aria-label='Remove image']").first().click();
await page.click("button:has-text('Save')"); await page.waitForSelector("text=Saved");
log("after removing a photo, files on disk:", files().length);

// enquiry alert
await page.goto(`${B}/admin`);
await page.waitForTimeout(1500);
const fd = new FormData();
Object.entries({ fullName: "Ravi Patil", companyName: "Patil Engineering", email: "ravi@example.com", phone: "9876543210", interest: "Hard Chrome Plating",
  enquiryType: "product", message: "Need hard chrome on 40 hydraulic rods, 25 mm diameter.", startedAt: String(Date.now() - 60000), consentVersion: "v1", consent: "yes", sourcePage: "/products/hard-chrome-plating" }).forEach(([k, v]) => fd.set(k, v));
const res = await fetch(`${B}/api/enquiries`, { method: "POST", body: fd }); log("enquiry API", res.status, JSON.stringify(await res.json()));
await page.waitForSelector("[role=alert]:has-text('New enquiry')", { timeout: 25000 });
log("alert card shown; title:", await page.title());
await page.screenshot({ path: "/tmp/addmet-shots/04-enquiry-alert.png" });
await page.click("a:has-text('Open enquiry')"); await page.waitForSelector("text=Reply on WhatsApp");
await page.screenshot({ path: "/tmp/addmet-shots/05-enquiry-detail.png", fullPage: true });
log("enquiry detail opens");

// security: add a backup device
await page.goto(`${B}/admin/security`);
await page.fill("#name", "Office phone"); await page.click("button:has-text('Add a device')");
await page.waitForSelector("img[alt^='QR']");
const s2 = (await page.textContent("code")).replace(/\s/g, "");
await page.fill("#code", code(s2)); await page.click("button:has-text('Add device')");
await page.waitForSelector("text=Device added"); log("backup device added; devices listed:", await page.locator("li:has-text('Added')").count());
await page.screenshot({ path: "/tmp/addmet-shots/06-security.png", fullPage: true });

// delete service
await page.goto(`${B}/admin/content/services`);
const row = page.locator("tr:has-text('Hard Chrome Plating')");
await row.locator("button:has-text('Delete')").click();
await page.locator('dialog[open] button:has-text("Confirm")').click();
await page.waitForSelector("tr:has-text('Hard Chrome Plating')", { state: "detached" });
log("service deleted; files on disk:", files().length);
const gone = await (await fetch(`${B}/products/hard-chrome-plating`)).status; log("product page after delete:", gone);

// sign out
await page.click("button:has-text('Sign out')"); await page.waitForURL(/\/admin\/login/);
await page.goto(`${B}/admin`); log("after sign-out /admin ->", new URL(page.url()).pathname);

// sign in again with the backup phone; replaying a code must fail
await page.fill("#email", "owner@example.com"); await page.fill("#password", "Test-password-123"); await page.click("button:has-text('Sign in')");
await page.waitForSelector("text=Two-factor authentication");
await page.fill("#code", code(s2)); await page.click("button:has-text('Verify')");
await page.waitForSelector("text=That code didn't work"); log("same code replayed -> rejected");
await page.fill("#code", code(s2, 1)); await page.click("button:has-text('Verify')");
await page.waitForURL(/\/admin$/); log("signed in with backup phone (next code)");

await browser.close();
