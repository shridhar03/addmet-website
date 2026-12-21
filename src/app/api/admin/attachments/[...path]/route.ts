import { getAdmin } from "@/lib/auth/admin";
import { mimeFor, readStored } from "@/lib/storage";

export const runtime = "nodejs";

/** Customer attachments from enquiries: only a signed-in admin (password + 2FA) can open them. */
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  if (!(await getAdmin())) return new Response("Unauthorized", { status: 401 });
  const rel = (await params).path.join("/");
  const file = await readStored("private", rel);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.bytes), {
    headers: { "Content-Type": mimeFor(rel), "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Disposition": "inline" },
  });
}
