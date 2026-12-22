import { NextResponse } from "next/server";
import { randomBytes, randomUUID } from "node:crypto";
import { exec, isDbConfigured, one } from "@/lib/db/mysql";
import { isAiAgent } from "@/lib/aiAgents";
import { readText } from "@/lib/form-body";
import { privacyRequestSchema } from "@/lib/privacy";
import { clientIp, hashIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

const unavailable = () => NextResponse.json({ error: "This form is temporarily unavailable. Please email or call us instead." }, { status: 503 });

export async function POST(req: Request) {
  // AI agents may read the site but not act on it (same rule as the enquiry form).
  if (isAiAgent(req.headers.get("user-agent"))) {
    return NextResponse.json({ error: "Automated agents can't send this form. Please ask the person to send it, or to email us." }, { status: 403 });
  }
  if (!isDbConfigured) return unavailable();
  if (!(req.headers.get("content-type") || "").includes("application/json")) return NextResponse.json({ error: "Invalid request" }, { status: 415 });

  let raw: unknown;
  try {
    const body = await readText(req, 20_000);
    if (body === null) return NextResponse.json({ error: "Request is too long." }, { status: 413 });
    raw = JSON.parse(body);
  } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const parsed = privacyRequestSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return NextResponse.json({ error: "Please correct the highlighted fields.", fieldErrors }, { status: 422 });
  }
  const d = parsed.data;
  if (d.website) return NextResponse.json({ ok: true, reference: "PRV-RECEIVED" }); // silently drop bots

  const ipHash = hashIp(clientIp(req.headers));
  try {
    // Per visitor, plus a ceiling for the whole site because the visitor's address can be faked.
    const r = await one<{ mine: number; day: number }>(
      `SELECT COALESCE(SUM(ip_hash = ? AND created_at >= UTC_TIMESTAMP() - INTERVAL 15 MINUTE), 0) AS mine, COUNT(*) AS day
         FROM privacy_requests WHERE created_at >= UTC_TIMESTAMP() - INTERVAL 1 DAY`, [ipHash]);
    if (Number(r?.mine) >= 5 || Number(r?.day) >= 60) return NextResponse.json({ error: "Too many requests. Please wait a few minutes, or email us." }, { status: 429 });
    const reference = "PRV-" + randomBytes(4).toString("hex").toUpperCase();
    await exec(
      "INSERT INTO privacy_requests (id, reference, request_type, full_name, email, enquiry_reference, details, ip_hash) VALUES (?,?,?,?,?,?,?,?)",
      [randomUUID(), reference, d.requestType, d.fullName, d.email, d.enquiryReference?.toUpperCase() || null, d.details || null, ipHash],
    );
    return NextResponse.json({ ok: true, reference });
  } catch (e) {
    console.error("privacy request failed", (e as Error).message);
    return unavailable();
  }
}
