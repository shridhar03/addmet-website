"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { assertAdmin } from "@/lib/auth/admin";
import { logActivity } from "@/lib/audit";
import { getResource } from "@/lib/admin/resources";
import { FormError, parseFields, storagePaths } from "@/lib/admin/parse";
import type { SupabaseClient } from "@supabase/supabase-js";
import { slugify } from "@/lib/validation";

export type ActionState = { ok: boolean; message: string; at?: number } | null;
const ok = (message: string): ActionState => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionState => ({ ok: false, message, at: Date.now() });

function errMsg(e: unknown): string {
  if (e instanceof FormError) return e.message;
  const m = (e as { message?: string; code?: string })?.message ?? "Unexpected error";
  if ((e as { code?: string })?.code === "23505") return "That slug/key already exists — choose another.";
  return m;
}
const revalidateAll = (paths: string[]) => paths.forEach((p) => revalidatePath(p, p === "/" ? "layout" : "page"));

/** Deletes uploaded photos/files that a save or delete left unused, so storage doesn't fill up. Best effort. */
async function removeUnused(supabase: SupabaseClient, before: string[], after: string[]) {
  const gone = [...new Set(before)].filter((p) => !after.includes(p));
  if (gone.length) await supabase.storage.from("public-assets").remove(gone).catch(() => undefined);
}

// ---------------- generic content resources ----------------
export async function saveResource(key: string, id: string | null, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const res = getResource(key);
  if (!res) return fail("Unknown resource");
  try {
    const { supabase, user } = await assertAdmin();
    const row = parseFields(res.fields, fd);
    if (id) {
      const { data: old } = await supabase.from(res.table).select("*").eq(res.idField, id).maybeSingle();
      const { error } = await supabase.from(res.table).update(row).eq(res.idField, id);
      if (error) throw error;
      await removeUnused(supabase, storagePaths(res.fields, old), storagePaths(res.fields, row));
    } else {
      const { error } = await supabase.from(res.table).insert(row);
      if (error) throw error;
    }
    await logActivity(supabase, user.id, id ? "update" : "create", res.table, id ?? String(row[res.idField] ?? ""), { fields: Object.keys(row) });
    revalidateAll(res.revalidate);
    revalidatePath(`/admin/content/${key}`);
  } catch (e) { return fail(errMsg(e)); }
  if (!id) redirect(`/admin/content/${key}?saved=1`);
  return ok("Saved");
}

export async function deleteResource(key: string, id: string): Promise<ActionState> {
  const res = getResource(key);
  if (!res) return fail("Unknown resource");
  try {
    const { supabase, user } = await assertAdmin();
    const { data: old } = await supabase.from(res.table).select("*").eq(res.idField, id).maybeSingle();
    const { error } = await supabase.from(res.table).delete().eq(res.idField, id);
    if (error) throw error;
    await removeUnused(supabase, storagePaths(res.fields, old), []);
    await logActivity(supabase, user.id, "delete", res.table, id);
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
    const { supabase, user } = await assertAdmin();
    const { error } = await supabase.from("enquiries").update({ status }).eq("id", id);
    if (error) throw error;
    await logActivity(supabase, user.id, "status_change", "enquiries", id, { status });
    revalidatePath(`/admin/enquiries/${id}`);
    revalidatePath("/admin/enquiries");
    return ok(`Status updated to ${status.replace(/_/g, " ")}`);
  } catch (e) { return fail(errMsg(e)); }
}

export async function addEnquiryNote(id: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const body = z.string().trim().min(1, "Note is empty").max(5000).parse(fd.get("body"));
    const { supabase, user } = await assertAdmin();
    const { error } = await supabase.from("enquiry_notes").insert({ enquiry_id: id, author_id: user.id, body });
    if (error) throw error;
    await logActivity(supabase, user.id, "note_added", "enquiries", id);
    revalidatePath(`/admin/enquiries/${id}`);
    return ok("Note added");
  } catch (e) { return fail(e instanceof z.ZodError ? e.issues[0].message : errMsg(e)); }
}

// ---------------- orders ----------------
const orderStatus = z.enum(["pending_payment", "paid", "processing", "shipped", "delivered", "cancelled", "refunded", "payment_failed"]);
/** Fulfilment transitions the admin may make. Payment states come only from verified gateway events. */
const allowedFrom: Record<string, string[]> = {
  paid: ["processing", "shipped", "cancelled", "refunded"],
  processing: ["shipped", "cancelled", "refunded"],
  shipped: ["delivered", "refunded"],
  delivered: ["refunded"],
  pending_payment: ["cancelled"],
  payment_failed: ["cancelled"],
};

export async function updateOrderStatus(id: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const next = orderStatus.parse(fd.get("status"));
    const { supabase, user } = await assertAdmin();
    const { data: order, error: e1 } = await supabase.from("orders").select("status").eq("id", id).single();
    if (e1) throw e1;
    if (!allowedFrom[order.status]?.includes(next)) return fail(`Cannot change an order from "${order.status}" to "${next}".`);
    const { error } = await supabase.from("orders").update({ status: next }).eq("id", id).eq("status", order.status);
    if (error) throw error;
    await logActivity(supabase, user.id, "status_change", "orders", id, { from: order.status, to: next });
    revalidatePath(`/admin/orders/${id}`);
    revalidatePath("/admin/orders");
    return ok(`Order marked ${next}`);
  } catch (e) { return fail(errMsg(e)); }
}

// ---------------- categories ----------------
export async function saveCategory(id: string | null, _prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const name = z.string().trim().min(1, "Name is required").max(120).parse(fd.get("name"));
    const slug = slugify(String(fd.get("slug") || name));
    const row = { name, slug, description: String(fd.get("description") || "") || null, sort_order: Number(fd.get("sort_order") || 0), is_published: fd.get("is_published") === "on" };
    const { supabase, user } = await assertAdmin();
    const q = id ? supabase.from("product_categories").update(row).eq("id", id) : supabase.from("product_categories").insert(row);
    const { error } = await q;
    if (error) throw error;
    await logActivity(supabase, user.id, id ? "update" : "create", "product_categories", id ?? slug);
    revalidatePath("/admin/categories");
    revalidatePath("/products");
    return ok("Category saved");
  } catch (e) { return fail(e instanceof z.ZodError ? e.issues[0].message : errMsg(e)); }
}

export async function deleteCategory(id: string): Promise<ActionState> {
  try {
    const { supabase, user } = await assertAdmin();
    const { error } = await supabase.from("product_categories").delete().eq("id", id);
    if (error) throw error;
    await logActivity(supabase, user.id, "delete", "product_categories", id);
    revalidatePath("/admin/categories");
    revalidatePath("/products");
    return ok("Category deleted — its products are now uncategorised");
  } catch (e) { return fail(errMsg(e)); }
}

// ---------------- products ----------------
const productSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
  slug: z.string().trim().max(80).optional(),
  sku: z.string().trim().max(80).optional(),
  category_id: z.string().uuid().optional().or(z.literal("")),
  short_description: z.string().trim().max(400).optional(),
  description: z.string().trim().max(20000).optional(),
  applications: z.string().optional(),
  properties: z.string().optional(),
  benefits: z.string().optional(),
  industries: z.string().optional(),
  purchase_mode: z.enum(["fixed_price", "quote_only", "unavailable"]),
  price: z.string().trim().optional(),
  gst_rate: z.coerce.number().min(0).max(28),
  shipping: z.string().trim().optional(),
  stock_status: z.enum(["in_stock", "made_to_order", "out_of_stock"]),
  status: z.enum(["draft", "published", "archived"]),
  datasheet_path: z.string().trim().max(500).optional(),
});

const rupeesToPaise = (s?: string) => {
  if (!s) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(s)) throw new FormError("Prices must be numbers with up to 2 decimals");
  return Math.round(Number(s) * 100);
};

const lines = (v?: string) => (v || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(0, 50);

export async function saveProduct(id: string | null, _prev: ActionState, fd: FormData): Promise<ActionState> {
  let newId = id;
  try {
    const d = productSchema.parse(Object.fromEntries(fd));
    const price = rupeesToPaise(d.price);
    if (d.purchase_mode === "fixed_price" && !price) throw new FormError("Fixed-price products need a price");
    const row = {
      name: d.name, slug: slugify(d.slug || d.name), sku: d.sku || null, category_id: d.category_id || null,
      short_description: d.short_description || null, description: d.description || null,
      applications: lines(d.applications), properties: lines(d.properties), benefits: lines(d.benefits), industries: lines(d.industries),
      purchase_mode: d.purchase_mode, price_paise: price, gst_rate: d.gst_rate, shipping_paise: rupeesToPaise(d.shipping) ?? 0,
      stock_status: d.stock_status, status: d.status, is_featured: fd.get("is_featured") === "on",
      datasheet_path: d.datasheet_path || null,
    };
    const { supabase, user } = await assertAdmin();
    if (id) {
      const { error } = await supabase.from("products").update(row).eq("id", id);
      if (error) throw error;
    } else {
      const { data, error } = await supabase.from("products").insert(row).select("id").single();
      if (error) throw error;
      newId = data.id;
    }
    const pid = newId!;

    // Specifications: replace set
    const labels = fd.getAll("spec.label").map(String), values = fd.getAll("spec.value").map(String);
    const specs = labels.map((l, i) => ({ product_id: pid, label: l.trim(), value: (values[i] ?? "").trim(), sort_order: i })).filter((s) => s.label && s.value);
    await supabase.from("product_specifications").delete().eq("product_id", pid);
    if (specs.length) { const { error } = await supabase.from("product_specifications").insert(specs); if (error) throw error; }

    // Images: replace set (files already uploaded to storage by the browser); delete photos that were removed.
    const paths = fd.getAll("image.path").map(String), alts = fd.getAll("image.alt").map(String);
    const { data: oldImgs } = await supabase.from("product_images").select("storage_path").eq("product_id", pid);
    await removeUnused(supabase, (oldImgs ?? []).map((x) => x.storage_path).filter((p) => p && !p.startsWith("/")), paths);
    const imgs = paths.map((p, i) => ({ product_id: pid, storage_path: p, alt: (alts[i] ?? "").trim(), sort_order: i })).filter((x) => x.storage_path);
    await supabase.from("product_images").delete().eq("product_id", pid);
    if (imgs.length) { const { error } = await supabase.from("product_images").insert(imgs); if (error) throw error; }

    // Variants: upsert existing ids, insert new, delete removed (keeps ids stable for past orders)
    const vIds = fd.getAll("variant.id").map(String), vNames = fd.getAll("variant.name").map(String);
    const vSkus = fd.getAll("variant.sku").map(String), vPrices = fd.getAll("variant.price").map(String), vStock = fd.getAll("variant.stock").map(String);
    const variants = vNames.map((n, i) => ({
      id: vIds[i] || undefined, product_id: pid, name: n.trim(), sku: vSkus[i]?.trim() || null,
      price_paise: rupeesToPaise(vPrices[i]?.trim()), stock_status: (vStock[i] || "made_to_order") as "in_stock", sort_order: i,
    })).filter((v) => v.name);
    const keep = variants.filter((v) => v.id).map((v) => v.id!);
    const { data: existing } = await supabase.from("product_variants").select("id").eq("product_id", pid);
    const remove = (existing ?? []).map((v) => v.id).filter((x) => !keep.includes(x));
    if (remove.length) await supabase.from("product_variants").delete().in("id", remove);
    for (const v of variants) {
      const { id: vid, ...rest } = v;
      const { error } = vid ? await supabase.from("product_variants").update(rest).eq("id", vid) : await supabase.from("product_variants").insert(rest);
      if (error) throw error;
    }

    await logActivity(supabase, user.id, id ? "update" : "create", "products", pid, { name: row.name, status: row.status });
    revalidatePath("/products");
    revalidatePath(`/products/${row.slug}`);
    revalidatePath("/", "layout");
    revalidatePath("/admin/products");
  } catch (e) {
    if (e instanceof z.ZodError) return fail(`${e.issues[0].path.join(".")}: ${e.issues[0].message}`);
    return fail(errMsg(e));
  }
  if (!id) redirect(`/admin/products/${newId}?created=1`);
  return ok("Product saved");
}

export async function deleteProduct(id: string): Promise<ActionState> {
  try {
    const { supabase, user } = await assertAdmin();
    const { data: used } = await supabase.from("order_items").select("id").eq("product_id", id).limit(1);
    if (used?.length) {
      // Keep order history intact: archive instead of hard delete.
      await supabase.from("products").update({ status: "archived" }).eq("id", id);
      await logActivity(supabase, user.id, "archive", "products", id);
      revalidatePath("/admin/products");
      revalidatePath("/products");
      return ok("Product has orders, so it was archived instead of deleted");
    }
    const { data: oldImgs } = await supabase.from("product_images").select("storage_path").eq("product_id", id);
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) throw error;
    await removeUnused(supabase, (oldImgs ?? []).map((x) => x.storage_path).filter((p) => p && !p.startsWith("/")), []);
    await logActivity(supabase, user.id, "delete", "products", id);
    revalidatePath("/admin/products");
    revalidatePath("/products");
    return ok("Product deleted");
  } catch (e) { return fail(errMsg(e)); }
}
