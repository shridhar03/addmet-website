import { Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth/admin";
import { AdminHeader, Empty, th, td } from "@/components/admin/ui";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { Modal } from "@/components/admin/Modal";
import { deleteCategory, saveCategory } from "../../actions";

export const metadata = { title: "Categories" };

function CategoryFields({ c }: { c?: { name: string; slug: string; description: string | null; sort_order: number; is_published: boolean } }) {
  return (
    <div className="grid gap-3">
      <div><label className="label">Name *<input name="name" required defaultValue={c?.name} className="field mt-1.5" /></label></div>
      <div><label className="label">Slug (auto if empty)<input name="slug" defaultValue={c?.slug} className="field mt-1.5" /></label></div>
      <div><label className="label">Description<textarea name="description" rows={2} defaultValue={c?.description ?? ""} className="field mt-1.5" /></label></div>
      <div><label className="label">Sort order<input name="sort_order" type="number" defaultValue={c?.sort_order ?? 0} className="field mt-1.5" /></label></div>
      <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" name="is_published" defaultChecked={c?.is_published ?? true} className="size-4 accent-navy-900" />Visible on website</label>
      <SubmitButton className="w-fit">Save category</SubmitButton>
    </div>
  );
}

export default async function CategoriesPage() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("product_categories").select("*,products(count)").order("sort_order");
  return (
    <>
      <AdminHeader title="Product categories" actions={
        <Modal title="New category" trigger={<><Plus className="size-4" />Add category</>} triggerClassName="inline-flex min-h-10 items-center gap-2 rounded-[3px] bg-navy-900 px-4 text-[14px] font-semibold text-white">
          <ActionForm action={saveCategory.bind(null, null)} resetOnSuccess><CategoryFields /></ActionForm>
        </Modal>
      } />
      <div className="overflow-x-auto border border-line bg-white">
        {data?.length ? (
          <table className="w-full min-w-[640px]">
            <thead className="border-b border-line bg-mist"><tr><th className={th}>Name</th><th className={th}>Slug</th><th className={th}>Products</th><th className={th}>Visible</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-line">
              {data.map((c) => (
                <tr key={c.id}>
                  <td className={`${td} font-medium`}>{c.name}</td><td className={`${td} font-mono text-[12px]`}>{c.slug}</td>
                  <td className={td}>{(c.products as unknown as { count: number }[])?.[0]?.count ?? 0}</td><td className={td}>{c.is_published ? "Yes" : "No"}</td>
                  <td className={`${td} flex justify-end gap-2`}>
                    <Modal title={`Edit ${c.name}`} trigger="Edit" triggerClassName="min-h-10 rounded-[3px] border border-line px-3 text-[13px]"><ActionForm action={saveCategory.bind(null, c.id)}><CategoryFields c={c} /></ActionForm></Modal>
                    <ConfirmButton action={deleteCategory.bind(null, c.id)} title={`Delete "${c.name}"?`} body="Products in this category will become uncategorised. This cannot be undone.">Delete</ConfirmButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty>No categories yet.</Empty>}
      </div>
    </>
  );
}
