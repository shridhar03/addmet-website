import { mimeFor, readStored } from "@/lib/storage";

export const runtime = "nodejs";

/** Serves uploaded photos and downloads. File names are random, so they can be cached forever. */
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const rel = (await params).path.join("/");
  const file = await readStored("public", rel);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": mimeFor(rel),
      "Content-Length": String(file.size),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      ...(rel.endsWith(".pdf") ? { "Content-Disposition": "inline" } : {}),
    },
  });
}
