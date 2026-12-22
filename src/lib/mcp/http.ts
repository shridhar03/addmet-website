import { createHash } from "node:crypto";

/** Public JSON that any website or agent may read, with caching and ETag support. */
export function publicJson(req: Request, body: unknown, contentType: string): Response {
  const text = JSON.stringify(body, null, 2);
  const etag = `"${createHash("sha256").update(text).digest("hex").slice(0, 16)}"`;
  const headers = {
    "Content-Type": contentType,
    "Cache-Control": "public, max-age=3600",
    ETag: etag,
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET",
    "Access-Control-Allow-Headers": "Content-Type, If-None-Match",
    "Access-Control-Expose-Headers": "ETag",
  };
  const seen = req.headers.get("if-none-match")?.split(",").map((t) => t.trim().replace(/^W\//, ""));
  return seen?.includes(etag) ? new Response(null, { status: 304, headers }) : new Response(text, { headers });
}
