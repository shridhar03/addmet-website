import "server-only";
import { one, query } from "@/lib/db/mysql";
import type { Field, Resource } from "./resources";

const JSON_TYPES = new Set<Field["type"]>(["list", "json", "specs", "images", "beforeafter"]);
const ident = (s: string) => `\`${s.replace(/`/g, "")}\``;

/** Turns a MySQL row into the shape the editor expects (parsed JSON, real booleans, yyyy-mm-dd dates). */
function normalise(res: Resource, row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...row };
  for (const f of res.fields) {
    const v = out[f.name];
    if (JSON_TYPES.has(f.type) && typeof v === "string") { try { out[f.name] = JSON.parse(v); } catch { out[f.name] = null; } }
    else if (f.type === "boolean") out[f.name] = Boolean(Number(v));
    else if (f.type === "date" && v instanceof Date) out[f.name] = v.toISOString().slice(0, 10);
  }
  return out;
}

export async function listRows(res: Resource) {
  const order = res.orderBy.split(",").map((c) => ident(c.trim())).join(", ");
  return (await query(`SELECT * FROM ${ident(res.table)} ORDER BY ${order}`)).map((r) => normalise(res, r));
}

export async function getRow(res: Resource, id: string) {
  const r = await one(`SELECT * FROM ${ident(res.table)} WHERE ${ident(res.idField)} = ?`, [id]);
  return r ? normalise(res, r) : null;
}

export async function countRows(res: Resource) {
  return Number((await one<{ n: number }>(`SELECT COUNT(*) AS n FROM ${ident(res.table)}`))?.n ?? 0);
}
