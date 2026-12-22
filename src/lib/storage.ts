import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

/**
 * Uploaded files live on the Hostinger disk, OUTSIDE the app folder, so a redeploy never wipes them.
 *   <UPLOAD_DIR>/public/...   photos and downloads, served at /media/...
 *   <UPLOAD_DIR>/private/...  enquiry attachments, admin-only
 */
export const UPLOAD_ROOT = path.resolve(process.env.UPLOAD_DIR || path.join(homedir(), "addmet-uploads"));
type Area = "public" | "private";

const MIME: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif", pdf: "application/pdf",
};
export const mimeFor = (p: string) => MIME[p.split(".").pop()?.toLowerCase() ?? ""] ?? "application/octet-stream";

/** Resolves a stored relative path inside its area; refuses anything that escapes it (../ tricks). */
export function resolveStored(area: Area, rel: string): string | null {
  if (!rel || rel.includes("\0") || !/^[a-z0-9/_.-]+$/i.test(rel)) return null;
  const base = path.join(UPLOAD_ROOT, area);
  const full = path.resolve(base, rel);
  return full.startsWith(base + path.sep) ? full : null;
}

const safeFolder = (f: string) => f.toLowerCase().replace(/[^a-z0-9/-]/g, "").replace(/\/+/g, "/").replace(/^\/|\/$/g, "").slice(0, 60) || "misc";

/** Saves bytes under a random, server-chosen name and returns the relative path stored in the database. */
export async function saveUpload(area: Area, folder: string, bytes: Uint8Array, ext: string): Promise<string> {
  const rel = `${safeFolder(folder)}/${randomUUID()}.${ext}`;
  const full = resolveStored(area, rel)!;
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, bytes, { flag: "wx" });
  return rel;
}

export async function readStored(area: Area, rel: string): Promise<{ bytes: Buffer; size: number } | null> {
  const full = resolveStored(area, rel);
  if (!full) return null;
  try { const s = await stat(full); if (!s.isFile()) return null; return { bytes: await readFile(full), size: s.size }; }
  catch { return null; }
}

/** Deletes stored files. Paths that point at the site's own images (starting with "/") are ignored. */
export async function removeStored(area: Area, rels: string[]): Promise<void> {
  for (const rel of rels) {
    const full = resolveStored(area, rel);
    if (full) await unlink(full).catch(() => undefined);
  }
}
