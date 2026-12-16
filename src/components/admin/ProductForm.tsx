"use client";
import { ActionForm, SubmitButton } from "./ActionForm";
import { RowsEditor } from "./RowsEditor";
import { ImagesEditor } from "./ImagesEditor";
import { UploadField } from "./Upload";
import type { ActionState } from "@/app/admin/actions";

export type ProductFormValue = {
  name?: string; slug?: string; sku?: string | null; category_id?: string | null; short_description?: string | null; description?: string | null;
  applications?: string[]; properties?: string[]; benefits?: string[]; industries?: string[]; purchase_mode?: string; price_paise?: number | null; gst_rate?: number; shipping_paise?: number; stock_status?: string;
  status?: string; is_featured?: boolean; datasheet_path?: string | null;
  specs?: { label: string; value: string }[]; images?: { path: string; alt: string }[];
  variants?: { id: string; name: string; sku: string | null; price_paise: number | null; stock_status: string }[];
};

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
          <div className="sm:col-span-2"><label className="label" htmlFor="properties">Key properties — shown as tags (one per line)</label><textarea id="properties" name="properties" rows={3} placeholder={"High hardness\nUniform thickness\nCorrosion resistant"} defaultValue={(v.properties ?? []).join("\n")} className="field" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="benefits">Benefits (one per line)</label><textarea id="benefits" name="benefits" rows={4} defaultValue={(v.benefits ?? []).join("\n")} className="field" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="applications">Applications (one per line)</label><textarea id="applications" name="applications" rows={3} defaultValue={(v.applications ?? []).join("\n")} className="field" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="industries">Industries served (one per line)</label><textarea id="industries" name="industries" rows={3} defaultValue={(v.industries ?? []).join("\n")} className="field" /></div>
        </section>
        <section className="border border-line bg-white p-5"><h2 className="mb-4 font-semibold text-navy-900">Images</h2><ImagesEditor initial={v.images ?? []} folder="products" /></section>
        <section className="border border-line bg-white p-5"><h2 className="mb-4 font-semibold text-navy-900">Specifications</h2>
          <RowsEditor prefix="spec" addLabel="Add specification" initial={v.specs ?? []} columns={[{ name: "label", label: "Label" }, { name: "value", label: "Value" }]} />
        </section>
      </div>
      <div className="grid content-start gap-6 lg:sticky lg:top-6">
        <section className="grid gap-4 border border-line bg-white p-5">
          <h2 className="font-semibold text-navy-900">Publishing</h2>
          <div><label className="label" htmlFor="status">Status</label><select id="status" name="status" defaultValue={v.status ?? "draft"} className="field"><option value="draft">Draft (hidden)</option><option value="published">Published</option><option value="archived">Archived</option></select></div>
          <div><label className="label" htmlFor="category_id">Category</label><select id="category_id" name="category_id" defaultValue={v.category_id ?? ""} className="field"><option value="">— None —</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" name="is_featured" defaultChecked={v.is_featured} className="size-4 accent-navy-900" />Feature on homepage</label>
        </section>
        {/* Enquiry-only catalogue: no prices. Customers send an enquiry from the product page. */}
        <input type="hidden" name="purchase_mode" value="quote_only" />
        <input type="hidden" name="gst_rate" value={String(v.gst_rate ?? 18)} />
        <input type="hidden" name="stock_status" value={v.stock_status ?? "made_to_order"} />
        <p className="rounded-[3px] border border-line bg-mist px-4 py-3 text-[13px] text-ink/65">No price is shown on the website. Customers see a &ldquo;Send enquiry&rdquo; form and WhatsApp button on this product&rsquo;s page.</p>
        <section className="border border-line bg-white p-5"><UploadField name="datasheet_path" kind="file" folder="datasheets" label="Datasheet (PDF)" defaultValue={v.datasheet_path} /></section>
        <SubmitButton className="w-full">Save product</SubmitButton>
      </div>
    </ActionForm>
  );
}
