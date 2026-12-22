import { NextResponse } from "next/server";
import { randomBytes, randomUUID } from "node:crypto";
import { enquirySchema, ATTACHMENT_MAX_BYTES, ATTACHMENT_TYPES, sniffFileType } from "@/lib/validation";
import { exec, isDbConfigured, toJson } from "@/lib/db/mysql";
import { clientIp, hashIp, isRateLimited } from "@/lib/rate-limit";
import { readFormData } from "@/lib/form-body";
import { isAiAgent } from "@/lib/aiAgents";
import { removeStored, saveUpload } from "@/lib/storage";

export const runtime = "nodejs";

const newReference = () => "ENQ-" + randomBytes(4).toString("hex").toUpperCase();

export async function POST(req: Request) {
  // AI agents may read the site but not act on it. An agent driving an ordinary browser can't be told apart.
  if (isAiAgent(req.headers.get("user-agent"))) {
    return NextResponse.json({ error: "Automated agents can't send enquiries. Please ask the person to use the contact page." }, { status: 403 });
  }
  if (!isDbConfigured) {
    return NextResponse.json({ error: "Enquiries are temporarily unavailable. Please call or email us." }, { status: 503 });
  }
  const ct = req.headers.get("content-type") || "";
  if (!ct.includes("multipart/form-data")) return NextResponse.json({ error: "Invalid request" }, { status: 415 });

  let form: FormData | null;
  try { form = await readFormData(req, ATTACHMENT_MAX_BYTES + 200_000); } catch { return NextResponse.json({ error: "Invalid form data" }, { status: 400 }); }
  if (!form) return NextResponse.json({ error: "Upload is too large (max 10 MB)." }, { status: 413 });

  const raw = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string"));
  const parsed = enquirySchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    if (fieldErrors.website) return NextResponse.json({ ok: true, reference: "ENQ-RECEIVED" }); // silently drop bots
    return NextResponse.json({ error: "Please correct the highlighted fields.", fieldErrors }, { status: 422 });
  }
  const d = parsed.data;
  // Bots submit instantly; humans take a few seconds.
  if (d.startedAt && Date.now() - d.startedAt < 2500) return NextResponse.json({ ok: true, reference: "ENQ-RECEIVED" });

  const ipHash = hashIp(clientIp(req.headers));
  try {
    if (await isRateLimited(ipHash)) {
      return NextResponse.json({ error: "Too many submissions. Please wait a few minutes or call us." }, { status: 429 });
    }
  } catch (e) {
    console.error("enquiry rate-limit check failed", (e as Error).message);
    return NextResponse.json({ error: "Enquiries are temporarily unavailable. Please call or email us." }, { status: 503 });
  }

  let attachmentPath: string | null = null;
  const file = form.get("attachment");
  if (file instanceof File && file.size > 0) {
    if (file.size > ATTACHMENT_MAX_BYTES) return NextResponse.json({ error: "File must be 10 MB or smaller.", fieldErrors: { attachment: "File must be 10 MB or smaller" } }, { status: 422 });
    const bytes = new Uint8Array(await file.arrayBuffer());
    const real = sniffFileType(bytes);
    if (!real || !ATTACHMENT_TYPES[real]) {
      return NextResponse.json({ error: "Unsupported file type.", fieldErrors: { attachment: "Upload a PDF, JPG, PNG or WebP" } }, { status: 422 });
    }
    try {
      // Random server-chosen name — never trust the client file name.
      attachmentPath = await saveUpload("private", `enquiries/${new Date().toISOString().slice(0, 7)}`, bytes, ATTACHMENT_TYPES[real]);
    } catch (e) {
      console.error("attachment save failed", (e as Error).message);
      return NextResponse.json({ error: "Could not upload the attachment. Please try again." }, { status: 500 });
    }
  }

  const requirements = Object.fromEntries(
    ([["material", d.material], ["part_size", d.partSize], ["thickness", d.thickness], ["purpose", d.purpose], ["needed_by", d.neededBy]] as const).filter(([, v]) => v),
  );
  for (let attempt = 0; attempt < 3; attempt++) {
    const reference = newReference();
    try {
      await exec(
        `INSERT INTO enquiries (id, reference, full_name, company_name, email, phone, interest, enquiry_type, quantity, requirements,
           consent_version, consent_at, message, attachment_path, source_page, ip_hash)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,UTC_TIMESTAMP(),?,?,?,?)`,
        [randomUUID(), reference, d.fullName, d.companyName || null, d.email, d.phone || null, d.interest || null, d.enquiryType,
          d.quantity || null, toJson(requirements), d.consentVersion || "unknown", d.message, attachmentPath, d.sourcePage?.slice(0, 300) || null, ipHash],
      );
      return NextResponse.json({ ok: true, reference });
    } catch (e) {
      if ((e as { code?: string }).code === "ER_DUP_ENTRY") continue; // reference collision: try another
      console.error("enquiry insert failed", (e as Error).message);
      break;
    }
  }
  if (attachmentPath) await removeStored("private", [attachmentPath]);
  return NextResponse.json({ error: "We couldn't save your enquiry. Please try again or call us." }, { status: 500 });
}
