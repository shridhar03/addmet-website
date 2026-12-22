/**
 * Checks the sign-in, 2FA, upload and enquiry limits against a running server and an EMPTY TEST database.
 * Needs an admin owner@example.com / Test-password-123 (npm run admin -- create owner@example.com). It resets that
 * admin's limits and 2FA and adds and removes enquiries, so never point it at the live site.
 *   BASE_URL=http://localhost:3100 DB_NAME=... DB_USER=... node --experimental-strip-types tests/e2e/security-limits.mjs
 */
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import mysql from "mysql2/promise";
import { hotp, base32Decode, currentStep } from "../../src/lib/auth/totp.ts";

const B = process.env.BASE_URL || "http://localhost:3100";
assert.match(B, /^http:\/\/(localhost|127\.0\.0\.1)/, "local servers only");
const db = await mysql.createConnection({ host: process.env.DB_HOST || "127.0.0.1", port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME });
const [[{ id: adminId }]] = await db.query("SELECT id FROM admin_users WHERE email = 'owner@example.com'");
const reset = async (mfa = false) => {
  await db.query("UPDATE admin_users SET failed_attempts = 0, locked_until = NULL");
  await db.query("DELETE FROM admin_mfa_limits").catch(() => undefined);
  await db.query("DELETE FROM login_attempts");
  if (mfa) { await db.query("DELETE FROM admin_mfa_factors"); await db.query("DELETE FROM admin_sessions"); }
};
let failed = 0;
const check = (name, ok, extra = "") => { console.log(ok ? "PASS" : "FAIL", name, extra); if (!ok) failed++; };

// Find the server action ids in the login page's scripts, as a script attacking the site would.
const html = await (await fetch(`${B}/admin/login`)).text();
const ids = {};
for (const src of new Set(html.match(/\/_next\/static\/chunks\/[^"\\]+\.js/g))) {
  for (const m of (await (await fetch(B + src)).text()).matchAll(/createServerReference\)\("([0-9a-f]+)"[^)]*?"(\w+)"\)/g)) ids[m[2]] = m[1];
}
let n = 0;
async function action(name, fields, cookie = "") {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(`_1_${k}`, v);
  fd.set("0", JSON.stringify([{ step: "password" }, "$K1"]));
  // A different made-up address every time: the limits must hold anyway.
  const r = await fetch(`${B}/admin/login`, { method: "POST", body: fd, headers: { "Next-Action": ids[name], Origin: B, Cookie: cookie, "X-Forwarded-For": `10.0.${n >> 8}.${n++ & 255}` } });
  const set = r.headers.getSetCookie().find((c) => c.startsWith("am_admin="));
  return { text: await r.text(), cookie: set?.split(";")[0] ?? "" };
}
const login = (password = "Test-password-123", email = "owner@example.com") => action("signInWithPassword", { email, password });

await reset(true);
check("the right password is accepted to begin with", (await login()).text.includes("mfa-enroll"));

// 1. A burst of wrong passwords must lock the account.
await reset(true);
await Promise.all(Array.from({ length: 12 }, () => login("wrong-password-xx")));
const locked = await login();
check("12 wrong passwords at once lock the account", !/mfa-(enroll|verify)/.test(locked.text));
const known = (await login("bad")).text.match(/"error":"([^"]+)"/)?.[1], unknown = (await login("bad", "nobody@example.com")).text.match(/"error":"([^"]+)"/)?.[1];
check("locked account and unknown email get the same answer", known === unknown, `(${known} | ${unknown})`);
await reset(true);

// 2. Set up a phone.
const first = await login();
const secret = first.text.match(/"secret":"([^"]+)"/)[1].replace(/\s/g, "");
const done = await action("verifySecondFactor", { code: hotp(base32Decode(secret), currentStep() - 1) }, first.cookie);
check("right password and code sign in", done.text.includes('"done"'));
const adminCookie = done.cookie;

// 3. Signing in again after a few wrong codes must not give endless guesses.
const valid = [-1, 0, 1, 2].map((o) => hotp(base32Decode(secret), currentStep() + o));
let wrong = 0; while (valid.includes(String(wrong).padStart(6, "0"))) wrong++;
const bad = String(wrong).padStart(6, "0");
let tested = 0;
for (let i = 0; i < 4; i++) {
  const s = await login();
  const rs = await Promise.all(Array.from({ length: 5 }, () => action("verifySecondFactor", { code: bad }, s.cookie)));
  tested += rs.filter((r) => /That code didn|Too many wrong codes/.test(r.text)).length;
}
check("at most 5 of 20 code guesses are checked", tested <= 5, `(${tested} checked)`);
const s2 = await login();
const right = await action("verifySecondFactor", { code: hotp(base32Decode(secret), currentStep() + 1) }, s2.cookie);
check("even the right code waits while 2FA is paused", !right.text.includes('"done"'));
const [log] = await db.query("SELECT action FROM activity_logs WHERE actor_id = ? AND action = 'wrong_2fa_codes'", [adminId]);
check("the pause shows in the activity log", log.length > 0);
await db.query("UPDATE admin_mfa_limits SET locked_until = UTC_TIMESTAMP() - INTERVAL 1 SECOND").catch(() => undefined);
const s3 = await login();
check("sign-in works again after the pause", (await action("verifySecondFactor", { code: hotp(base32Decode(secret), currentStep() + 1) }, s3.cookie)).text.includes('"done"'));

// 4. Oversized body without a Content-Length header.
const big = (url, headers = {}) => {
  let sent = 0; const chunk = new Uint8Array(1024 * 1024);
  const body = new ReadableStream({ pull(c) { if (sent >= 30) return c.close(); sent++; c.enqueue(chunk); } });
  return fetch(B + url, { method: "POST", body, duplex: "half", headers: { "content-type": "multipart/form-data; boundary=x", ...headers } }).then((r) => r.status, (e) => e.cause?.code ?? "closed");
};
const a = await big("/api/enquiries"), b = await big("/api/admin/upload", { Cookie: adminCookie });
check("30 MB body without a length is refused", [a, b].every((s) => s === 413 || s === "ECONNRESET" || s === "UND_ERR_SOCKET" || s === "EPIPE"), `(${a}, ${b})`);

// 5. Enquiries from made-up addresses hit the site-wide ceiling.
const tag = `limit-${randomBytes(4).toString("hex")}`;
const enquiry = (i) => {
  const fd = new FormData();
  Object.entries({ fullName: "Limit Test", companyName: tag, email: "test@example.com", phone: "9876543210", message: "Automated limit test, please ignore.", consent: "yes", consentVersion: "t" }).forEach(([k, v]) => fd.set(k, v));
  return fetch(`${B}/api/enquiries`, { method: "POST", body: fd, headers: { "X-Forwarded-For": `10.9.0.${i}` } }).then((r) => r.status);
};
const codes = []; for (let i = 0; i < 40; i++) codes.push(await enquiry(i));
const okCount = codes.filter((c) => c === 200).length;
check("enquiry flood from many addresses stops at 30 an hour", okCount > 0 && okCount <= 30 && codes.at(-1) === 429, `(${okCount} accepted)`);
await db.query("DELETE FROM enquiries WHERE company_name = ?", [tag]);

// 6. Doors that must stay shut.
for (const [url, want] of [["/api/admin/enquiries/export", 401], ["/api/admin/attachments/enquiries/x.pdf", 401], ["/admin/setup?token=wrong", 404]]) {
  const r = await fetch(B + url, { headers: { Cookie: "am_admin=forged" } });
  check(`${url} without a real session`, r.status === want, `(${r.status})`);
  check(`${url} is noindex`, /noindex/.test(r.headers.get("x-robots-tag") ?? ""));
}
check("public pages stay indexable", !(await fetch(B + "/")).headers.get("x-robots-tag"));

await reset(true); await db.end();
console.log(failed ? `${failed} FAILED` : "ALL PASSED"); process.exitCode = failed ? 1 : 0;
