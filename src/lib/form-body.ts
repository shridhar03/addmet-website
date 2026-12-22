/**
 * Reads a request body, stopping as soon as it is larger than maxBytes. The Content-Length header
 * can be missing or wrong, so the bytes themselves are counted; otherwise one huge request could
 * use up the server's memory. Returns null when the body is too large.
 */
async function readBody(req: Request, maxBytes: number): Promise<Blob | null> {
  if (Number(req.headers.get("content-length") || 0) > maxBytes) return null;
  if (!req.body) return new Blob();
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
  return new Blob(chunks);
}

/** A multipart form, or null when it is larger than maxBytes. */
export async function readFormData(req: Request, maxBytes: number): Promise<FormData | null> {
  const body = await readBody(req, maxBytes);
  if (!body) return null;
  if (!body.size) return new FormData();
  return new Response(body, { headers: { "content-type": req.headers.get("content-type") || "" } }).formData();
}

/** The body as text (for JSON), or null when it is larger than maxBytes. */
export async function readText(req: Request, maxBytes: number): Promise<string | null> {
  return (await readBody(req, maxBytes))?.text() ?? null;
}
