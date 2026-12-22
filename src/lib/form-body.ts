/**
 * Reads a multipart form, stopping as soon as it is larger than maxBytes. The Content-Length header
 * can be missing or wrong, so the bytes themselves are counted; otherwise one huge request could
 * use up the server's memory. Returns null when the body is too large.
 */
export async function readFormData(req: Request, maxBytes: number): Promise<FormData | null> {
  if (Number(req.headers.get("content-length") || 0) > maxBytes) return null;
  if (!req.body) return new FormData();
  const reader = req.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) { await reader.cancel().catch(() => undefined); return null; }
    chunks.push(value);
  }
  return new Response(new Blob(chunks), { headers: { "content-type": req.headers.get("content-type") || "" } }).formData();
}
