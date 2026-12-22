import { test } from "node:test";
import assert from "node:assert/strict";
import { base32Decode, base32Encode, hotp, verifyTotp } from "../src/lib/auth/totp.ts";
import { hashPassword, verifyPassword } from "../src/lib/auth/password.ts";
import { open, seal } from "../src/lib/auth/secretbox.ts";
import { toCSV } from "../src/lib/admin/csv.ts";
import { sniffFileType, slugify, enquirySchema } from "../src/lib/validation.ts";
import { parseFields, storagePaths } from "../src/lib/admin/parse.ts";
import { checkEmail, checkMobile } from "../src/lib/contact.ts";
import { privacyRequestSchema } from "../src/lib/privacy.ts";
import { CONSENT_VERSION, consentNotice, NOTICE_LANGS } from "../src/content/consent.ts";
import { isAiAgent } from "../src/lib/aiAgents.ts";
import { aiCatalog, serverCard, wellKnownServerCard } from "../src/lib/mcp/card.ts";
import { profiles } from "../src/content/profiles.ts";

test("CSV escapes quotes/newlines and neutralises formulas", () => {
  const csv = toCSV([{ a: '=HYPERLINK("x")', b: 'he said "hi"\nbye', c: null }], ["a", "b", "c"]);
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
  assert.ok(csv.includes('"he said ""hi""\nbye"'));
  assert.ok(csv.startsWith("﻿a,b,c\r\n"));
});

test("file sniffing checks real magic bytes", () => {
  assert.equal(sniffFileType(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])), "application/pdf");
  assert.equal(sniffFileType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  assert.equal(sniffFileType(new TextEncoder().encode("<script>alert(1)</script>")), null);
});
test("slugify", () => assert.equal(slugify("  Nickel–PTFE Coating (Grade A) "), "nickel-ptfe-coating-grade-a"));

test("enquiry schema: valid, honeypot, bad email", () => {
  const base = { fullName: "Asha Patil", email: "ASHA@Example.com", phone: "9876543210", message: "Need ENP on 200 brass pins", consent: "yes" };
  assert.ok(!enquirySchema.safeParse({ ...base, consent: "" }).success, "consent is required");
  const ok = enquirySchema.safeParse(base);
  assert.ok(ok.success && ok.data.email === "asha@example.com");
  assert.ok(!enquirySchema.safeParse({ ...base, website: "http://spam" }).success);
  assert.ok(!enquirySchema.safeParse({ ...base, email: "nope" }).success);
  assert.ok(!enquirySchema.safeParse({ ...base, message: "short" }).success);
});
test("admin parseFields: lists, specs, json, required, slug", () => {
  const fd = new FormData();
  fd.set("name", "X"); fd.set("slug", "good-slug"); fd.set("benefits", "a\n\n b \n"); fd.set("images", '[{"src":"p.webp","alt":"x"}]');
  fd.append("specs.label", "Thickness"); fd.append("specs.value", "5 µm"); fd.append("specs.label", ""); fd.append("specs.value", "");
  fd.set("is_verified", "on");
  const row = parseFields([
    { name: "name", label: "Name", type: "text", required: true }, { name: "slug", label: "Slug", type: "text" },
    { name: "benefits", label: "B", type: "list" }, { name: "images", label: "I", type: "json" },
    { name: "specs", label: "S", type: "specs" }, { name: "is_verified", label: "V", type: "boolean" },
  ], fd);
  assert.deepEqual(row.benefits, ["a", "b"]);
  assert.deepEqual(row.specs, [{ label: "Thickness", value: "5 µm" }]);
  assert.equal(row.is_verified, true);
  const bad = new FormData(); bad.set("slug", "Bad Slug");
  assert.throws(() => parseFields([{ name: "slug", label: "Slug", type: "text" }], bad), /Slug/);
  assert.throws(() => parseFields([{ name: "name", label: "Name", type: "text", required: true }], new FormData()), /required/);
});

test("email check: real formats pass, broken ones and typos fail", () => {
  for (const ok of ["a@b.co", "Ravi.Kumar+quotes@Company.CO.IN", "o'neil@mail.example.org"]) assert.ok(checkEmail(ok).ok, ok);
  assert.deepEqual(checkEmail(" Ravi@Gmail.COM "), { ok: true, value: "ravi@gmail.com" });
  for (const bad of ["", "nope", "a@b", "a@b.c", "a..b@c.com", ".a@c.com", "a.@c.com", "a@-c.com", "a@c..com", "a b@c.com", "a@c.com.", "a@c.123"]) assert.ok(!checkEmail(bad).ok, bad);
  const typo = checkEmail("ravi@gmial.com");
  assert.ok(!typo.ok && typo.error.includes("ravi@gmail.com"));
});

test("mobile check: Indian 10-digit with optional +91/0, or + country code", () => {
  for (const [input, want] of [["9876543210", "+91 98765 43210"], ["+91 98765 43210", "+91 98765 43210"], ["+91-98765-43210", "+91 98765 43210"],
    ["919876543210", "+91 98765 43210"], ["09876543210", "+91 98765 43210"], ["(+91) 6123 456 789", "+91 61234 56789"], ["+44 7911 123456", "+447911123456"]]) {
    assert.deepEqual(checkMobile(input), { ok: true, value: want }, input);
  }
  for (const bad of ["", "12345", "98765432", "5876543210", "98765432101", "+91 5876543210", "9999999999", "98765abc10", "+1 23", "0"]) assert.ok(!checkMobile(bad).ok, bad);
});

test("enquiry schema requires a valid mobile and tidies it", () => {
  const base = { fullName: "Ravi Kumar", email: "ravi@example.com", phone: "98765 43210", message: "Need ENP on 200 brackets", consent: "yes" };
  const r = enquirySchema.safeParse(base);
  assert.ok(r.success && r.data.phone === "+91 98765 43210");
  assert.ok(!enquirySchema.safeParse({ ...base, phone: "" }).success);
  assert.ok(!enquirySchema.safeParse({ ...base, phone: "12345" }).success);
  assert.ok(!enquirySchema.safeParse({ ...base, email: "ravi@gmial.com" }).success);
});

// RFC 6238 appendix B test vectors (SHA-1, 8 digits) and RFC 4226 HOTP values (6 digits).
const rfcSecret = Buffer.from("12345678901234567890");
test("HOTP matches RFC 4226 test values", () => {
  assert.deepEqual([0, 1, 2, 9].map((c) => hotp(rfcSecret, c)), ["755224", "287082", "359152", "520489"]);
});
test("TOTP matches RFC 6238 test vectors", () => {
  assert.equal(hotp(rfcSecret, Math.floor(59 / 30), 8), "94287082");
  assert.equal(hotp(rfcSecret, Math.floor(1111111109 / 30), 8), "07081804");
  assert.equal(hotp(rfcSecret, Math.floor(2000000000 / 30), 8), "69279037");
});
test("TOTP verify: accepts ±1 step, refuses replay and wrong codes", () => {
  const b32 = base32Encode(rfcSecret);
  assert.deepEqual(base32Decode(b32), rfcSecret);
  const now = 1_700_000_000_000, step = Math.floor(now / 30000);
  assert.equal(verifyTotp(hotp(rfcSecret, step), b32, 0, now), step);
  assert.equal(verifyTotp(hotp(rfcSecret, step - 1), b32, 0, now), step - 1);
  assert.equal(verifyTotp(hotp(rfcSecret, step + 2), b32, 0, now), null);
  assert.equal(verifyTotp(hotp(rfcSecret, step), b32, step, now), null, "same code twice is refused");
  assert.equal(verifyTotp("12345", b32, 0, now), null);
});
test("passwords: scrypt hash verifies, wrong password fails, salts differ", async () => {
  const a = await hashPassword("Correct horse battery"), b = await hashPassword("Correct horse battery");
  assert.notEqual(a, b);
  assert.ok(await verifyPassword("Correct horse battery", a));
  assert.ok(!(await verifyPassword("correct horse battery", a)));
  assert.ok(!(await verifyPassword("x", "not-a-hash")));
});
test("2FA secrets are encrypted and tamper-evident", () => {
  process.env.APP_SECRET = "test-secret-test-secret-test-secret-123";
  const sealed = seal("JBSWY3DPEHPK3PXP");
  assert.ok(!sealed.includes("JBSWY3DPEHPK3PXP"));
  assert.equal(open(sealed), "JBSWY3DPEHPK3PXP");
  const parts = sealed.split("."); parts[3] = Buffer.from("tampered!!").toString("base64");
  assert.throws(() => open(parts.join(".")));
});
test("storagePaths finds uploaded files but ignores the site's own images", () => {
  const fields = [{ name: "images", label: "", type: "images" }, { name: "before_after", label: "", type: "beforeafter" }] as Parameters<typeof storagePaths>[0];
  const row = { images: [{ src: "services/a.webp" }, { src: "/images/own.webp" }], before_after: { before: "services/b.jpg", after: "https://x.test/c.jpg" } };
  assert.deepEqual(storagePaths(fields, row), ["services/a.webp", "services/b.jpg"]);
});

test("privacy request form: valid requests pass, vague ones are refused", () => {
  const base = { requestType: "erase", fullName: "Asha Patil", email: "ASHA@Example.com" };
  const ok = privacyRequestSchema.safeParse(base);
  assert.ok(ok.success && ok.data.email.endsWith("@example.com"));
  assert.ok(!privacyRequestSchema.safeParse({ ...base, requestType: "other" }).success);
  assert.ok(!privacyRequestSchema.safeParse({ ...base, requestType: "correct", details: "" }).success, "a correction needs details");
  assert.ok(!privacyRequestSchema.safeParse({ ...base, enquiryReference: "x' OR 1=1" }).success);
});

test("consent notice: every language states the same parts and the version fits the database column", () => {
  const keys = Object.keys(consentNotice.en).sort();
  for (const { code } of NOTICE_LANGS) {
    assert.deepEqual(Object.keys(consentNotice[code]).sort(), keys);
    assert.ok(Object.values(consentNotice[code]).every((v) => v.trim().length > 3));
    assert.ok(`${CONSENT_VERSION}-${code}`.length <= 40);
  }
});

test("AI agents are recognised, people and search engines are not", () => {
  assert.ok(isAiAgent("Mozilla/5.0; compatible; GPTBot/1.2; +https://openai.com/gptbot"));
  assert.ok(isAiAgent("Mozilla/5.0 (compatible; Claude-User/1.0)"));
  assert.ok(!isAiAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/142.0 Safari/537.36"));
  assert.ok(!isAiAgent("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"));
  assert.ok(!isAiAgent(null));
});

test("MCP server card: valid shape, one endpoint, no private data", () => {
  const card = serverCard(), known = wellKnownServerCard();
  assert.match(card.name, /^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/);
  assert.ok(card.description.length <= 100 && card.title.length <= 100);
  assert.equal(card.remotes[0].url, known.transport.endpoint);
  assert.deepEqual([known.serverInfo.name, known.serverInfo.version], [card.name, card.version]);
  assert.equal(aiCatalog().entries[0].url, `${card.remotes[0].url}/server-card`);
});

test("sameAs profiles are distinct https links", () => {
  assert.equal(new Set(profiles).size, profiles.length);
  for (const p of profiles) assert.equal(new URL(p).protocol, "https:");
});
