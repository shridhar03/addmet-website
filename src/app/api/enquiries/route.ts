import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { enquirySchema, ATTACHMENT_MAX_BYTES, ATTACHMENT_TYPES, sniffFileType } from "@/lib/validation";
import { createServiceClient } from "@/lib/supabase/service";
import { clientIp, hashIp, isRateLimited } from "@/lib/rate-limit";
import { isSupabaseConfigured } from "@/lib/env";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!isSupabaseConfigured || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Enquiries are temporarily unavailable. Please call or email us." }, { status: 503 });
  }
  const ct = req.headers.get("content-type") || "";
  if (!ct.includes("multipart/form-data")) return NextResponse.json({ error: "Invalid request" }, { status: 415 });
  if (Number(req.headers.get("content-length") || 0) > ATTACHMENT_MAX_BYTES + 200_000) {
    return NextResponse.json({ error: "Upload is too large (max 10 MB)." }, { status: 413 });
  }

  let form: FormData;
  try { form = await req.formData(); } catch { return NextResponse.json({ error: "Invalid form data" }, { status: 400 }); }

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

  const db = createServiceClient();
  const ipHash = hashIp(clientIp(req.headers));
  if (await isRateLimited(db, "enquiries", ipHash)) {
    return NextResponse.json({ error: "Too many submissions. Please wait a few minutes or call us." }, { status: 429 });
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
    // Random server-chosen name — never trust the client file name.
    attachmentPath = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${ATTACHMENT_TYPES[real]}`;
    const up = await db.storage.from("enquiry-attachments").upload(attachmentPath, bytes, { contentType: real, upsert: false });
    if (up.error) {
      console.error("attachment upload failed", up.error.message);
      return NextResponse.json({ error: "Could not upload the attachment. Please try again." }, { status: 500 });
    }
  }

  const { data, error } = await db
    .from("enquiries")
    .insert({
      full_name: d.fullName,
      company_name: d.companyName || null,
      email: d.email,
      phone: d.phone || null,
      interest: d.interest || null,
      enquiry_type: d.enquiryType,
      quantity: d.quantity || null,
      requirements: Object.fromEntries(
        ([["material", d.material], ["part_size", d.partSize], ["thickness", d.thickness], ["purpose", d.purpose], ["needed_by", d.neededBy]] as const)
          .filter(([, v]) => v),
      ),
      consent_version: d.consentVersion || "unknown",
      consent_at: new Date().toISOString(),
      message: d.message,
      attachment_path: attachmentPath,
      source_page: d.sourcePage?.slice(0, 300) || null,
      ip_hash: ipHash,
    })
    .select("reference")
    .single();

  if (error) {
    console.error("enquiry insert failed", error.message);
    if (attachmentPath) await db.storage.from("enquiry-attachments").remove([attachmentPath]);
    return NextResponse.json({ error: "We couldn't save your enquiry. Please try again or call us." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, reference: data.reference });
}
