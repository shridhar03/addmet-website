"use client";
import { ActionForm, SubmitButton } from "./ActionForm";
import { RowsEditor } from "./RowsEditor";
import { ImagesEditor } from "./ImagesEditor";
import { UploadField } from "./Upload";
import type { ActionState } from "@/app/admin/actions";

export type ProductFormValue = {
  name?: string; slug?: string; sku?: string | null; category_id?: string | null; short_description?: string | null; description?: string | null;
  applications?: string[]; purchase_mode?: string; price_paise?: number | null; gst_rate?: number; shipping_paise?: number; stock_status?: string;
  status?: string; is_featured?: boolean; datasheet_path?: string | null;
  specs?: { label: string; value: string }[]; images?: { path: string; alt: string }[];
  variants?: { id: string; name: string; sku: string | null; price_paise: number | null; stock_status: string }[];
};
const rupees = (p?: number | null) => (p ? (p / 100).toFixed(2) : "");

export function ProductForm({ action, value = {}, categories }: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>; value?: ProductFormValue; categories: { id: string; name: string }[];
}) {
  const v = value;
  return (
    <ActionForm action={action} className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <div className="grid content-start gap-6">
        <section className="grid gap-4 border border-line bg-white p-5 sm:grid-cols-2">
          <h2 className="font-semibold text-navy-900 sm:col-span-2">Basics</h2>
          <div className="sm:col-span-2"><label className="label" htmlFor="name">Product name *</label><input id="name" name="name" required defaultValue={v.name} className="field" /></div>
          <div><label className="label" htmlFor="slug">URL slug (auto from name if empty)</label><input id="slug" name="slug" defaultValue={v.slug} className="field" /></div>
          <div><label className="label" htmlFor="sku">SKU</label><input id="sku" name="sku" defaultValue={v.sku ?? ""} className="field" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="short_description">Short description</label><input id="short_description" name="short_description" maxLength={400} defaultValue={v.short_description ?? ""} className="field" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="description">Description (blank line = new paragraph)</label><textarea id="description" name="description" rows={6} defaultValue={v.description ?? ""} className="field" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="applications">Applications (one per line)</label><textarea id="applications" name="applications" rows={3} defaultValue={(v.applications ?? []).join("\n")} className="field" /></div>
        </section>
        <section className="border border-line bg-white p-5"><h2 className="mb-4 font-semibold text-navy-900">Images</h2><ImagesEditor initial={v.images ?? []} folder="products" /></section>
        <section className="border border-line bg-white p-5"><h2 className="mb-4 font-semibold text-navy-900">Specifications</h2>
          <RowsEditor prefix="spec" addLabel="Add specification" initial={v.specs ?? []} columns={[{ name: "label", label: "Label" }, { name: "value", label: "Value" }]} />
        </section>
        <section className="border border-line bg-white p-5"><h2 className="mb-1 font-semibold text-navy-900">Variants</h2><p className="mb-4 text-[13px] text-ink/55">Optional. A variant price overrides the product price. If variants exist, customers must choose one.</p>
          <RowsEditor prefix="variant" addLabel="Add variant" initial={(v.variants ?? []).map((x) => ({ id: x.id, name: x.name, sku: x.sku ?? "", price: rupees(x.price_paise), stock: x.stock_status }))}
            columns={[{ name: "id", label: "", hidden: true }, { name: "name", label: "Name" }, { name: "sku", label: "SKU", width: "w-32" }, { name: "price", label: "Price ₹", width: "w-28" }, { name: "stock", label: "Stock", type: "select", options: ["made_to_order", "in_stock", "out_of_stock"], width: "w-40" }]} />
        </section>
      </div>
      <div className="grid content-start gap-6 lg:sticky lg:top-6">
        <section className="grid gap-4 border border-line bg-white p-5">
          <h2 className="font-semibold text-navy-900">Publishing</h2>
          <div><label className="label" htmlFor="status">Status</label><select id="status" name="status" defaultValue={v.status ?? "draft"} className="field"><option value="draft">Draft (hidden)</option><option value="published">Published</option><option value="archived">Archived</option></select></div>
          <div><label className="label" htmlFor="category_id">Category</label><select id="category_id" name="category_id" defaultValue={v.category_id ?? ""} className="field"><option value="">— None —</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" name="is_featured" defaultChecked={v.is_featured} className="size-4 accent-navy-900" />Feature on homepage</label>
        </section>
        <section className="grid gap-4 border border-line bg-white p-5">
          <h2 className="font-semibold text-navy-900">Pricing & availability</h2>
          <div><label className="label" htmlFor="purchase_mode">How customers buy</label><select id="purchase_mode" name="purchase_mode" defaultValue={v.purchase_mode ?? "quote_only"} className="field"><option value="fixed_price">Fixed price — buy online</option><option value="quote_only">Quotation only</option><option value="unavailable">Not available online</option></select></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label" htmlFor="price">Price ₹ (excl. GST)</label><input id="price" name="price" inputMode="decimal" defaultValue={rupees(v.price_paise)} className="field" /></div>
            <div><label className="label" htmlFor="gst_rate">GST %</label><select id="gst_rate" name="gst_rate" defaultValue={String(v.gst_rate ?? 18)} className="field">{[0, 5, 12, 18, 28].map((g) => <option key={g} value={g}>{g}%</option>)}</select></div>
          </div>
          <div><label className="label" htmlFor="shipping">Shipping charge ₹</label><input id="shipping" name="shipping" inputMode="decimal" defaultValue={rupees(v.shipping_paise)} className="field" /></div>
          <div><label className="label" htmlFor="stock_status">Stock</label><select id="stock_status" name="stock_status" defaultValue={v.stock_status ?? "made_to_order"} className="field"><option value="in_stock">In stock</option><option value="made_to_order">Made to order</option><option value="out_of_stock">Out of stock</option></select></div>
        </section>
        <section className="border border-line bg-white p-5"><UploadField name="datasheet_path" kind="file" folder="datasheets" label="Datasheet (PDF)" defaultValue={v.datasheet_path} /></section>
        <SubmitButton className="w-full">Save product</SubmitButton>
      </div>
    </ActionForm>
  );
}
