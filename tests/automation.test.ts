import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { buildLogBody, logEnquiry, makeReference } from "../src/lib/enquiryLog.ts";

// ---- Website side -------------------------------------------------------------
test("enquiry reference looks like AM-YYMMDD-XXXX and avoids look-alike characters", () => {
  const ref = makeReference(new Date(2026, 11, 21), () => 0.5);
  assert.match(ref, /^AM-261221-[A-Z2-9]{4}$/);
  for (let i = 0; i < 200; i++) assert.doesNotMatch(makeReference().slice(10), /[01OIL]/);
});

test("log body carries only the listed form fields, plus reference and channel", () => {
  const form: Record<string, string> = { fullName: "Asha", email: "a@b.in", phone: "+91 98765 43210", consent: "yes", attachment: "x.pdf", secret: "no" };
  const body = buildLogBody((k) => form[k] ?? "", "AM-261221-ABCD", "WhatsApp");
  assert.equal(body.get("reference"), "AM-261221-ABCD");
  assert.equal(body.get("sentVia"), "WhatsApp");
  assert.equal(body.get("fullName"), "Asha");
  assert.equal(body.get("attachment"), null);
  assert.equal(body.get("secret"), null);
  assert.equal(body.get("companyName"), null, "empty fields are left out");
});

test("logEnquiry posts without CORS preflight and never throws", async () => {
  const calls: [string, RequestInit][] = [];
  const orig = globalThis.fetch;
  globalThis.fetch = (async (u: string, init: RequestInit) => { calls.push([u, init]); throw new Error("offline"); }) as typeof fetch;
  try {
    logEnquiry(new URLSearchParams({ a: "1" }), "https://script.google.com/macros/s/x/exec");
    logEnquiry(new URLSearchParams({ a: "1" }), ""); // switched off: no request
    await new Promise((r) => setTimeout(r, 0));
  } finally { globalThis.fetch = orig; }
  assert.equal(calls.length, 1);
  assert.equal(calls[0][1].mode, "no-cors");
  assert.equal(calls[0][1].keepalive, true);
});

// ---- Google Apps Script helpers (loaded from the .gs file) --------------------
const gs = vm.createContext({});
vm.runInContext(readFileSync(new URL("../automation/google-apps-script/Code.gs", import.meta.url), "utf8"), gs);
const S = { quoteReminderHours: 24, reviewDelayDays: 2, reviewUrl: "https://g.page/r/test/review", sendFromHour: 9, sendUntilHour: 19 };
const at = (d: number, h: number) => new Date(2026, 11, d, h, 0, 0);

test("sheet cells can't be turned into formulas", () => {
  assert.equal(gs.cleanCell("=IMPORTXML(1)"), "'=IMPORTXML(1)");
  assert.equal(gs.cleanCell("+91 98765"), "'+91 98765");
  assert.equal(gs.cleanCell("  ok  "), "ok");
  assert.equal(gs.cleanCell("x".repeat(600)).length, 500);
});

test("WhatsApp numbers get India's code when written as 10 digits", () => {
  assert.equal(gs.waNumber("+91 98765 43210"), "919876543210");
  assert.equal(gs.waNumber("09876543210"), "919876543210");
  assert.equal(gs.waNumber("98765 43210"), "919876543210");
  assert.equal(gs.waNumber("+44 7700 900123"), "447700900123");
  assert.equal(gs.waNumber("123"), "");
});

test("references from the site and from hand-typed rows match the same pattern", () => {
  assert.ok(gs.isValidReference(makeReference()));
  assert.ok(gs.isValidReference(gs.newReference(new Date())));
  assert.ok(!gs.isValidReference("AM-1-ABCD"));
});

test("quote reminder: only for New rows, after 24 hours, once, in working hours", () => {
  const row = { Status: "New", Received: at(20, 10) };
  assert.equal(gs.dueActions(row, at(21, 9), S).quoteReminder, false, "23 hours");
  assert.equal(gs.dueActions(row, at(21, 11), S).quoteReminder, true);
  assert.equal(gs.dueActions({ ...row, "Quote reminder sent": at(21, 11) }, at(21, 12), S).quoteReminder, false, "already sent");
  assert.equal(gs.dueActions({ ...row, Status: "Quote sent" }, at(21, 12), S).quoteReminder, false);
  assert.equal(gs.dueActions(row, at(21, 23), S).quoteReminder, false, "not at night");
});

test("review request: 2 days after Delivered, needs a review link, once", () => {
  const row = { Status: "Delivered", "Delivered on": at(18, 0) };
  assert.equal(gs.dueActions(row, at(19, 12), S).reviewRequest, false, "1 day");
  assert.equal(gs.dueActions(row, at(20, 10), S).reviewRequest, true);
  assert.equal(gs.dueActions({ ...row, "Review requested": at(20, 10) }, at(20, 11), S).reviewRequest, false);
  assert.equal(gs.dueActions(row, at(20, 10), { ...S, reviewUrl: "" }).reviewRequest, false);
  assert.equal(gs.dueActions(row, at(20, 7), S).reviewRequest, false, "not before 9 AM");
});
