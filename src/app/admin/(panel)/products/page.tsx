import Link from "next/link";
import { Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth/admin";
import { AdminHeader, LinkButton, StatusBadge, Empty, th, td } from "@/components/admin/ui";
import { formatINR } from "@/lib/money";

export const metadata = { title: "Products" };

export default async function ProductsAdmin({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  let q = supabase.from("products").select("id,name,sku,status,purchase_mode,price_paise,stock_status,is_featured,updated_at,category:product_categories(name)").order("updated_at", { ascending: false });
  if (sp.status) q = q.eq("status", sp.status);
  if (sp.q) { const t = sp.q.replace(/[%_,()]/g, " ").trim(); if (t) q = q.or(`name.ilike.%${t}%,sku.ilike.%${t}%`); }
  const { data } = await q;
  return (
    <>
      <AdminHeader title="Products" description="Draft products are never shown on the website." actions={<LinkButton href="/admin/products/new" primary><Plus className="size-4" />Add product</LinkButton>} />
      <form className="mb-4 flex flex-wrap gap-2 border border-line bg-white p-3">
        <input name="q" defaultValue={sp.q} placeholder="Search name or SKU" aria-label="Search" className="field max-w-sm py-2" />
        <select name="status" defaultValue={sp.status ?? ""} aria-label="Status" className="field w-44 py-2"><option value="">All statuses</option><option>draft</option><option>published</option><option>archived</option></select>
        <button className="min-h-10 rounded-[3px] bg-navy-900 px-4 text-[14px] font-semibold text-white">Filter</button>
      </form>
      <div className="overflow-x-auto border border-line bg-white">
        {data?.length ? (
          <table className="w-full min-w-[760px]">
            <thead className="border-b border-line bg-mist"><tr><th className={th}>Product</th><th className={th}>Category</th><th className={th}>Price</th><th className={th}>Stock</th><th className={th}>Status</th></tr></thead>
            <tbody className="divide-y divide-line">
              {data.map((p) => (
                <tr key={p.id} className="hover:bg-mist/60">
                  <td className={td}><Link href={`/admin/products/${p.id}`} className="font-medium text-steel-600 hover:underline">{p.name}</Link>{p.is_featured && <span className="ml-2 text-[11px] text-gold-500">★ featured</span>}<span className="block font-mono text-[11px] text-ink/45">{p.sku}</span></td>
                  <td className={td}>{(p.category as unknown as { name: string } | null)?.name ?? "—"}</td>
                  <td className={td}>{p.purchase_mode === "fixed_price" && p.price_paise ? formatINR(p.price_paise) : p.purchase_mode.replace(/_/g, " ")}</td>
                  <td className={`${td} capitalize`}>{p.stock_status.replace(/_/g, " ")}</td>
                  <td className={td}><StatusBadge status={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty>No products yet. <Link href="/admin/products/new" className="text-steel-600 underline">Add the first product</Link>.</Empty>}
      </div>
    </>
  );
}
