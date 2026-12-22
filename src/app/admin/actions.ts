"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { assertAdmin } from "@/lib/auth/admin";
import { logActivity } from "@/lib/audit";
import { getResource, type Field } from "@/lib/admin/resources";
import { FormError, parseFields, storagePaths } from "@/lib/admin/parse";
import { exec, one, query, toJson } from "@/lib/db/mysql";
import { removeStored } from "@/lib/storage";

export type ActionState = { ok: boolean; message: string; at?: number } | null;
const ok = (message: string): ActionState => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionState => ({ ok: false, message, at: Date.now() });

function errMsg(e: unknown): string {
  if (e instanceof FormError) return e.message;
  if ((e as { code?: string })?.code === "ER_DUP_ENTRY") return "That web address / key already exists — choose another.";
  if ((e as Error)?.message === "Unauthorized") return "Your session ended. Please sign in again.";
  console.error("admin action failed", e);
  return "Something went wrong. Please try again.";
}
const revalidateAll = (paths: string[]) => paths.forEach((p) => revalidatePath(p, p === "/" ? "layout" : "page"));
const JSON_TYPES = new Set<Field["type"]>(["list", "json", "specs", "images", "beforeafter"]);
const q = (name: string) => `\`${name.replace(/`/g, "")}\``; // identifiers come from the whitelist in resources.ts

/** Deletes uploaded photos/files that a save or delete left unused, so the disk doesn't fill up. */
async function removeUnused(before: string[], after: string[]) {
  const gone = [...new Set(before)].filter((p) => !after.includes(p));
  if (gone.length) await removeStored("public", gone);
}

function toDbValue(f: Field, v: unknown) {
  if (JSON_TYPES.has(f.type)) return v == null ? (f.type === "beforeafter" ? null : toJson(f.type === "json" ? {} : [])) : toJson(v);
  if (f.type === "boolean") return v ? 1 : 0;
  return (v as string | number | null) ?? null;
}

// ---------------- generic content resources (services, gallery, page text, …) ----------------
export async function saveResource(key: string, id: string | null, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const res = getResource(key);
  if (!res) return fail("Unknown resource");
  try {
    const { user } = await assertAdmin();
    const row = parseFields(res.fields, fd);
    const cols = res.fields.map((f) => f.name);
    const vals = res.fields.map((f) => toDbValue(f, row[f.name]));
    if (id) {
      const old = await one(`SELECT * FROM ${q(res.table)} WHERE ${q(res.idField)} = ?`, [id]);
      if (!old) return fail("This item no longer exists.");
      await exec(`UPDATE ${q(res.table)} SET ${cols.map((c) => `${q(c)} = ?`).join(", ")} WHERE ${q(res.idField)} = ?`, [...vals, id]);
      await removeUnused(storagePaths(res.fields, parseStored(res.fields, old)), storagePaths(res.fields, row));
    } else {
      const withId = res.idField === "id" ? { cols: ["id", ...cols], vals: [randomUUID(), ...vals] } : { cols, vals };
      await exec(`INSERT INTO ${q(res.table)} (${withId.cols.map(q).join(", ")}) VALUES (${withId.cols.map(() => "?").join(", ")})`, withId.vals);
    }
    await logActivity(user.id, id ? "update" : "create", res.table, id ?? String(row[res.idField] ?? row.slug ?? row.name ?? ""), { fields: cols });
    revalidateAll(res.revalidate);
    revalidatePath(`/admin/content/${key}`);
  } catch (e) { return fail(errMsg(e)); }
  if (!id) redirect(`/admin/content/${key}?saved=1`);
  return ok("Saved");
}

/** Rows read from MySQL keep JSON as text; parse the JSON fields so stored file paths can be found. */
function parseStored(fields: Field[], row: Record<string, unknown>) {
  const out: Record<string, unknown> = { ...row };
  for (const f of fields) if (JSON_TYPES.has(f.type) && typeof out[f.name] === "string") { try { out[f.name] = JSON.parse(out[f.name] as string); } catch { /* ignore */ } }
  return out;
}

export async function deleteResource(key: string, id: string): Promise<ActionState> {
  const res = getResource(key);
  if (!res) return fail("Unknown resource");
  try {
    const { user } = await assertAdmin();
    const old = await one(`SELECT * FROM ${q(res.table)} WHERE ${q(res.idField)} = ?`, [id]);
    await exec(`DELETE FROM ${q(res.table)} WHERE ${q(res.idField)} = ?`, [id]);
    if (old) await removeUnused(storagePaths(res.fields, parseStored(res.fields, old)), []);
    await logActivity(user.id, "delete", res.table, id, { name: old?.name ?? old?.title ?? null });
    revalidateAll(res.revalidate);
    revalidatePath(`/admin/content/${key}`);
    return ok("Deleted");
  } catch (e) { return fail(errMsg(e)); }
}

// ---------------- enquiries ----------------
const enquiryStatus = z.enum(["new", "contacted", "in_discussion", "quotation_sent", "converted", "closed"]);

export async function updateEnquiryStatus(id: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const status = enquiryStatus.parse(fd.get("status"));
    const { user } = await assertAdmin();
    await exec("UPDATE enquiries SET status = ? WHERE id = ?", [status, id]);
    await logActivity(user.id, "status_change", "enquiries", id, { status });
    revalidatePath(`/admin/enquiries/${id}`);
    revalidatePath("/admin/enquiries");
    return ok(`Status updated to ${status.replace(/_/g, " ")}`);
  } catch (e) { return fail(e instanceof z.ZodError ? "Choose a valid status" : errMsg(e)); }
}

export async function addEnquiryNote(id: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const body = z.string().trim().min(1, "Note is empty").max(5000).parse(fd.get("body"));
    const { user } = await assertAdmin();
    await exec("INSERT INTO enquiry_notes (id, enquiry_id, author_id, body) VALUES (?,?,?,?)", [randomUUID(), id, user.id, body]);
    await logActivity(user.id, "note_added", "enquiries", id);
    revalidatePath(`/admin/enquiries/${id}`);
    return ok("Note added");
  } catch (e) { return fail(e instanceof z.ZodError ? e.issues[0].message : errMsg(e)); }
}

export async function deleteEnquiry(id: string): Promise<ActionState> {
  try {
    const { user } = await assertAdmin();
    const e = await one<{ attachment_path: string | null; reference: string }>("SELECT attachment_path, reference FROM enquiries WHERE id = ?", [id]);
    await exec("DELETE FROM enquiries WHERE id = ?", [id]);
    if (e?.attachment_path) await removeStored("private", [e.attachment_path]);
    await logActivity(user.id, "delete", "enquiries", id, { reference: e?.reference });
    revalidatePath("/admin/enquiries");
    return ok("Enquiry deleted");
  } catch (e) { return fail(errMsg(e)); }
}

/** Closes a person's data request and records what was done, as proof that it was handled. */
export async function resolvePrivacyRequest(id: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const status = z.enum(["done", "declined"]).parse(fd.get("status"));
    const outcome = z.string().trim().min(5, "Write what you did").max(2000).parse(fd.get("outcome"));
    const { user } = await assertAdmin();
    await exec("UPDATE privacy_requests SET status = ?, outcome = ?, resolved_at = UTC_TIMESTAMP() WHERE id = ? AND status = 'open'", [status, outcome, id]);
    await logActivity(user.id, "resolve", "privacy_requests", id, { status });
    revalidatePath("/admin/privacy");
    revalidatePath("/admin");
    return ok("Request closed");
  } catch (e) { return fail(e instanceof z.ZodError ? e.issues[0].message : errMsg(e)); }
}

/**
 * For the live alerts. First call (cursor null) returns a starting point on the server's clock;
 * later calls return enquiries received after the cursor and move it forward.
 */
export async function pollEnquiries(cursor: string | null) {
  await assertAdmin();
  type E = { id: string; reference: string; full_name: string; company_name: string | null; interest: string | null; created_at: Date };
  if (!cursor) {
    const r = await one<{ t: Date | null }>("SELECT MAX(created_at) AS t FROM enquiries");
    return { cursor: (r?.t ?? new Date()).toISOString(), items: [] as (Omit<E, "created_at"> & { created_at: string })[] };
  }
  const since = new Date(cursor);
  if (Number.isNaN(since.getTime())) return { cursor: new Date().toISOString(), items: [] };
  const rows = await query<E>(
    "SELECT id, reference, full_name, company_name, interest, created_at FROM enquiries WHERE created_at > ? ORDER BY created_at LIMIT 20", [since]);
  const items = rows.map((e) => ({ ...e, created_at: e.created_at.toISOString() }));
  return { cursor: items.length ? items[items.length - 1].created_at : cursor, items };
}
