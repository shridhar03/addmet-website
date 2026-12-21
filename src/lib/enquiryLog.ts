/**
 * Sends a copy of each website enquiry to ADD MET's Google Sheet (a Google Apps Script
 * web app, see automation/README.md). The script logs it, emails the customer an
 * acknowledgement and alerts ADD MET.
 *
 * Used by the static GitHub Pages build, where the site has no server of its own.
 * No imports: the unit tests load this file directly with Node.
 */

/**
 * The Apps Script web app URL (ends in /exec). Public by design: anyone can post an
 * enquiry, just as anyone can fill in the form. Leave empty to switch logging off.
 * Can be overridden at build time with NEXT_PUBLIC_ENQUIRY_LOG_URL.
 */
export const ENQUIRY_LOG_URL = process.env.NEXT_PUBLIC_ENQUIRY_LOG_URL || "";

const REF_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I/L

/** A short reference the customer and ADD MET can both quote, e.g. AM-261221-4K7Q. */
export function makeReference(now = new Date(), random: () => number = Math.random): string {
  const yy = String(now.getFullYear()).slice(2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  let tail = "";
  for (let i = 0; i < 4; i++) tail += REF_CHARS[Math.floor(random() * REF_CHARS.length)];
  return `AM-${yy}${mm}${dd}-${tail}`;
}

/** Form fields that are sent to the sheet. Nothing else from the form leaves the browser. */
export const LOGGED_FIELDS = [
  "fullName", "companyName", "email", "phone", "interest", "material", "partSize", "thickness",
  "purpose", "quantity", "neededBy", "message", "enquiryType", "sourcePage", "consent",
  "consentVersion", "startedAt", "website",
] as const;

/** Builds the url-encoded body for the sheet. */
export function buildLogBody(get: (k: string) => string, reference: string, sentVia: "WhatsApp" | "Email"): URLSearchParams {
  const body = new URLSearchParams();
  body.set("reference", reference);
  body.set("sentVia", sentVia);
  for (const k of LOGGED_FIELDS) {
    const v = get(k);
    if (v) body.set(k, v);
  }
  return body;
}

/**
 * Fire-and-forget: never blocks or breaks the WhatsApp / email hand-off.
 * "no-cors" with a url-encoded body needs no CORS preflight, which Apps Script can't answer;
 * "keepalive" lets the request finish while the page opens WhatsApp.
 */
export function logEnquiry(body: URLSearchParams, url = ENQUIRY_LOG_URL): void {
  if (!url || typeof fetch !== "function") return;
  try {
    fetch(url, { method: "POST", mode: "no-cors", keepalive: true, body }).catch(() => {});
  } catch {
    /* logging is best-effort */
  }
}
