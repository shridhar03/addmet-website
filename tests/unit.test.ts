import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { computeTotals, formatINR } from "../src/lib/money.ts";
import { verifyPaymentSignature, verifyWebhookSignature } from "../src/lib/razorpay.ts";
import { toCSV } from "../src/lib/admin/csv.ts";
import { sniffFileType, slugify, enquirySchema, checkoutSchema } from "../src/lib/validation.ts";
import { parseFields } from "../src/lib/admin/parse.ts";
import { checkEmail, checkMobile } from "../src/lib/contact.ts";

test("totals: GST per line, rounded; shipping = max per consignment", () => {
  const t = computeTotals([
    { unitPricePaise: 12345, quantity: 3, gstRate: 18, shippingPaise: 5000 },
    { unitPricePaise: 999, quantity: 1, gstRate: 5, shippingPaise: 8000 },
  ]);
  assert.equal(t.subtotal, 37035 + 999);
  assert.equal(t.tax, Math.round(37035 * 0.18) + Math.round(999 * 0.05));
  assert.equal(t.shipping, 8000);
  assert.equal(t.total, t.subtotal + t.tax + t.shipping);
});
test("totals: rejects bad price/quantity", () => {
  assert.throws(() => computeTotals([{ unitPricePaise: 0, quantity: 1, gstRate: 18, shippingPaise: 0 }]));
  assert.throws(() => computeTotals([{ unitPricePaise: 100, quantity: 1000, gstRate: 18, shippingPaise: 0 }]));
  assert.throws(() => computeTotals([{ unitPricePaise: 10.5, quantity: 1, gstRate: 18, shippingPaise: 0 }]));
});
test("formatINR uses Indian grouping", () => assert.match(formatINR(12345678), /1,23,456\.78/));

test("razorpay checkout signature verifies and rejects tampering", () => {
  const secret = "test_secret";
  const sig = createHmac("sha256", secret).update("order_A|pay_B").digest("hex");
  assert.ok(verifyPaymentSignature({ orderId: "order_A", paymentId: "pay_B", signature: sig, secret }));
  assert.ok(!verifyPaymentSignature({ orderId: "order_A", paymentId: "pay_C", signature: sig, secret }));
  assert.ok(!verifyPaymentSignature({ orderId: "order_A", paymentId: "pay_B", signature: sig, secret: "wrong" }));
  assert.ok(!verifyPaymentSignature({ orderId: "order_A", paymentId: "pay_B", signature: "short", secret }));
});
test("razorpay webhook signature uses the raw body", () => {
  const body = '{"event":"payment.captured","payload":{}}';
  const sig = createHmac("sha256", "wh").update(body).digest("hex");
  assert.ok(verifyWebhookSignature(body, sig, "wh"));
  assert.ok(!verifyWebhookSignature(body + " ", sig, "wh"));
});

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
test("checkout schema requires valid PIN and uuid items", () => {
  const addr = { fullName: "A B", line1: "Plot 1", city: "Kolhapur", state: "Maharashtra", postalCode: "416122", phone: "+91 98765 43210" };
  const good = { idempotencyKey: crypto.randomUUID(), customer: { fullName: "A B", email: "a@b.co", phone: "9876543210" }, billing: addr, shippingSameAsBilling: true, items: [{ productId: crypto.randomUUID(), quantity: 2 }] };
  assert.ok(checkoutSchema.safeParse(good).success);
  assert.ok(!checkoutSchema.safeParse({ ...good, billing: { ...addr, postalCode: "012345" } }).success);
  assert.ok(!checkoutSchema.safeParse({ ...good, items: [] }).success);
  assert.ok(!checkoutSchema.safeParse({ ...good, items: [{ productId: "x", quantity: 1 }] }).success);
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
