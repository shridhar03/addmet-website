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
