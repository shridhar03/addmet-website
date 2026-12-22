import type { Field } from "./resources";

export class FormError extends Error {}

/** Converts a FormData submission into a typed row according to the field config. */
export function parseFields(fields: Field[], fd: FormData): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  for (const f of fields) {
    const raw = fd.get(f.name);
    const s = typeof raw === "string" ? raw.trim() : "";
    switch (f.type) {
      case "boolean": row[f.name] = fd.get(f.name) === "on"; break;
      case "number": row[f.name] = s === "" ? 0 : Number(s); if (Number.isNaN(row[f.name])) throw new FormError(`${f.label} must be a number`); break;
      case "list": row[f.name] = s ? s.split(/\r?\n/).map((x) => x.trim()).filter(Boolean) : []; break;
      case "json":
        try { row[f.name] = s ? JSON.parse(s) : f.name === "images" ? [] : {}; } catch { throw new FormError(`${f.label} is not valid JSON`); }
        break;
      case "images": {
        const paths = fd.getAll(`${f.name}.path`).map(String), alts = fd.getAll(`${f.name}.alt`).map(String);
        row[f.name] = paths.map((src, i) => ({ src: src.trim(), alt: (alts[i] ?? "").trim() })).filter((x) => x.src).slice(0, 30);
        break;
      }
      case "beforeafter": {
        const get = (k: string) => String(fd.get(`${f.name}.${k}`) ?? "").trim();
        const before = get("before"), after = get("after");
        if (Boolean(before) !== Boolean(after)) throw new FormError(`${f.label}: upload both a before and an after photo, or neither`);
        row[f.name] = before && after ? { before, after, alt: get("alt") || undefined, caption: get("caption") || undefined } : null;
        break;
      }
      case "specs": {
        const labels = fd.getAll(`${f.name}.label`).map(String), values = fd.getAll(`${f.name}.value`).map(String);
        row[f.name] = labels.map((l, i) => ({ label: l.trim(), value: (values[i] ?? "").trim() })).filter((r) => r.label && r.value);
        break;
      }
      default: row[f.name] = s === "" ? null : s;
    }
    if (f.required && (row[f.name] === null || row[f.name] === "")) throw new FormError(`${f.label} is required`);
  }
  if (typeof row.slug === "string" && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(row.slug)) throw new FormError("Slug must be lowercase letters, numbers and dashes");
  return row;
}

/** Storage paths (public-assets bucket) referenced by a row, for removing files that are no longer used. */
export function storagePaths(fields: Field[], row: Record<string, unknown> | null | undefined): string[] {
  if (!row) return [];
  const out: string[] = [];
  const add = (p: unknown) => { if (typeof p === "string" && p && !p.startsWith("/") && !/^https?:/.test(p)) out.push(p); };
  for (const f of fields) {
    const v = row[f.name];
    if (f.type === "image" || f.type === "file") add(v);
    else if (f.type === "images" && Array.isArray(v)) v.forEach((i) => add((i as { src?: string })?.src));
    else if (f.type === "beforeafter" && v && typeof v === "object") { add((v as { before?: string }).before); add((v as { after?: string }).after); }
  }
  return out;
}
