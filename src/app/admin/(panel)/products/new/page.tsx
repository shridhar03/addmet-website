import Link from "next/link";
import { requireAdmin } from "@/lib/auth/admin";
import { AdminHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";
import { saveProduct } from "../../../actions";

export const metadata = { title: "New product" };

export default async function NewProduct() {
  const { supabase } = await requireAdmin();
  const { data: categories } = await supabase.from("product_categories").select("id,name").order("sort_order");
  return (
    <>
      <p className="mb-2 text-[13px]"><Link href="/admin/products" className="text-steel-600 hover:underline">← Products</Link></p>
      <AdminHeader title="New product" />
      <ProductForm action={saveProduct.bind(null, null)} categories={categories ?? []} />
    </>
  );
}
