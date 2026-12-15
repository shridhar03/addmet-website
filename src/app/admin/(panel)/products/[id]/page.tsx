import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/admin";
import { AdminHeader, StatusBadge } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteProduct, saveProduct } from "../../../actions";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const [{ data: p }, { data: categories }] = await Promise.all([
    supabase.from("products").select("*,product_specifications(label,value,sort_order),product_images(storage_path,alt,sort_order),product_variants(id,name,sku,price_paise,stock_status,sort_order)").eq("id", id).maybeSingle(),
    supabase.from("product_categories").select("id,name").order("sort_order"),
  ]);
  if (!p) notFound();
  const by = (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order;
  return (
    <>
      <p className="mb-2 text-[13px]"><Link href="/admin/products" className="text-steel-600 hover:underline">← Products</Link></p>
      <AdminHeader title={p.name} actions={<>
        <StatusBadge status={p.status} />
        {p.status === "published" && <a href={`/products/${p.slug}`} target="_blank" className="inline-flex min-h-10 items-center rounded-[3px] border border-line bg-white px-3 text-[13px]">View on site</a>}
        <ConfirmButton action={deleteProduct.bind(null, id)} redirectTo="/admin/products" title="Delete this product?" body="This permanently removes the product, its images list, specifications and variants. Products that appear in orders are archived instead.">Delete</ConfirmButton>
      </>} />
      <ProductForm
        action={saveProduct.bind(null, id)}
        categories={categories ?? []}
        value={{
          ...p,
          specs: [...p.product_specifications].sort(by),
          images: [...p.product_images].sort(by).map((i: { storage_path: string; alt: string }) => ({ path: i.storage_path, alt: i.alt })),
          variants: [...p.product_variants].sort(by),
        }}
      />
    </>
  );
}
