import { NextResponse } from "next/server";
import { assertAdmin } from "@/lib/auth/admin";
import { sniffFileType } from "@/lib/validation";
import { readFormData } from "@/lib/form-body";
import { saveUpload } from "@/lib/storage";
import { logActivity } from "@/lib/audit";

export const runtime = "nodejs";
const MAX = 10 * 1024 * 1024;
const ALLOWED: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "application/pdf": "pdf" };

/** Admin photo/file upload. The real file type is read from its bytes, never trusted from the browser. */
export async function POST(req: Request) {
  let admin;
  try { admin = await assertAdmin(); } catch { return NextResponse.json({ error: "Please sign in again." }, { status: 401 }); }
  let fd: FormData | null;
  try { fd = await readFormData(req, MAX + 100_000); } catch { return NextResponse.json({ error: "Invalid upload" }, { status: 400 }); }
  if (!fd) return NextResponse.json({ error: "Max file size is 10 MB" }, { status: 413 });
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "No file" }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: "Max file size is 10 MB" }, { status: 413 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const real = sniffFileType(bytes);
  const ext = real ? ALLOWED[real] : undefined;
  if (!ext) return NextResponse.json({ error: "Upload a JPG, PNG, WebP, AVIF or PDF file" }, { status: 415 });
  const path = await saveUpload("public", String(fd.get("folder") || "misc"), bytes, ext);
  await logActivity(admin.user.id, "upload", "media", path, { size: file.size });
  return NextResponse.json({ path });
}
