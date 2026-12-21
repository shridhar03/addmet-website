/**
 * Email and mobile-number checks shared by the enquiry form (browser) and the
 * enquiry API (server), so both accept and reject exactly the same input.
 * No imports: the unit tests load this file directly with Node.
 */

// Local part: letters, digits and . _ % + - ' (no leading, trailing or double dots).
// Domain: dot-separated labels of letters, digits and inner hyphens, ending in a 2+ letter TLD.
const EMAIL_RE =
  /^(?!\.)(?!.*\.\.)[A-Za-z0-9._%+'-]{1,64}(?<!\.)@(?=.{4,253}$)(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/;

/** Common misspellings of popular mail domains, mapped to the real domain. */
const DOMAIN_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com", "gamil.com": "gmail.com", "gmai.com": "gmail.com", "gmail.co": "gmail.com",
  "gmail.con": "gmail.com", "gmail.cm": "gmail.com", "gmail.in": "gmail.com", "gmal.com": "gmail.com",
  "gnail.com": "gmail.com", "gmaill.com": "gmail.com", "gmail.om": "gmail.com", "gmali.com": "gmail.com",
  "yahooo.com": "yahoo.com", "yaho.com": "yahoo.com", "yahoo.con": "yahoo.com", "yahoo.co": "yahoo.com",
  "yhoo.com": "yahoo.com",
  "hotmial.com": "hotmail.com", "hotmai.com": "hotmail.com", "hotmail.con": "hotmail.com", "hotmal.com": "hotmail.com",
  "outlok.com": "outlook.com", "outlook.con": "outlook.com", "outloo.com": "outlook.com",
  "rediffmial.com": "rediffmail.com", "redifmail.com": "rediffmail.com", "rediffmail.con": "rediffmail.com",
  "iclod.com": "icloud.com", "icloud.con": "icloud.com",
};

export type CheckResult = { ok: true; value: string } | { ok: false; error: string };

/** Validates an email address. On success returns it trimmed and in lower case. */
export function checkEmail(input: string): CheckResult {
  const s = input.trim();
  if (!s) return { ok: false, error: "Please enter your email address" };
  if (s.length > 200 || !EMAIL_RE.test(s)) {
    return { ok: false, error: "Enter a valid email address, e.g. name@company.com" };
  }
  const lower = s.toLowerCase();
  const at = lower.lastIndexOf("@");
  const fix = DOMAIN_TYPOS[lower.slice(at + 1)];
  if (fix) return { ok: false, error: `Did you mean ${lower.slice(0, at)}@${fix}?` };
  return { ok: true, value: lower };
}

/**
 * Validates a mobile number.
 * - Indian numbers: 10 digits starting 6–9, optionally written with +91, 91 or a leading 0.
 *   Returned as "+91 98765 43210".
 * - Other countries: must start with + and the country code, 8–15 digits in all.
 * Spaces, dashes, dots and brackets are ignored.
 */
export function checkMobile(input: string): CheckResult {
  const raw = input.trim();
  if (!raw) return { ok: false, error: "Please enter your mobile number" };
  if (!/^\(?\+?[0-9 ()\-.]+$/.test(raw)) return { ok: false, error: "Use digits only, e.g. 98765 43210" };
  const plus = /^\(?\+/.test(raw);
  let d = raw.replace(/\D/g, "");

  const isIndian = !plus || d.startsWith("91");
  if (isIndian) {
    if (plus || (d.length === 12 && d.startsWith("91"))) d = d.slice(2);
    else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
    if (d.length !== 10) return { ok: false, error: "Enter a 10-digit mobile number, e.g. 98765 43210" };
    if (!/^[6-9]/.test(d)) return { ok: false, error: "Indian mobile numbers start with 6, 7, 8 or 9" };
    if (/^(\d)\1{9}$/.test(d)) return { ok: false, error: "Enter your real mobile number" };
    return { ok: true, value: `+91 ${d.slice(0, 5)} ${d.slice(5)}` };
  }
  if (d.length < 8 || d.length > 15 || d.startsWith("0")) {
    return { ok: false, error: "Enter the number with its country code, e.g. +44 7911 123456" };
  }
  return { ok: true, value: `+${d}` };
}
