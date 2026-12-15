import Link from "next/link";
import { requireAdmin } from "@/lib/auth/admin";
import { AdminHeader } from "@/components/admin/ui";
import { resources } from "@/lib/admin/resources";

export const metadata = { title: "Website content" };

export default async function ContentIndex() {
  const { supabase } = await requireAdmin();
  const counts = await Promise.all(resources.map((r) => supabase.from(r.table).select("*", { count: "exact", head: true }).then((x) => x.count ?? 0)));
  return (
    <>
      <AdminHeader title="Website content" description="Edit treatments, industries, certifications, downloads, gallery, page text and contact details." />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {resources.map((r, i) => (
          <li key={r.key}><Link href={`/admin/content/${r.key}`} className="block h-full border border-line bg-white p-5 transition-colors hover:border-steel-600">
            <p className="font-semibold text-navy-900">{r.label}</p><p className="mt-1 text-[13px] text-ink/55">{counts[i]} {counts[i] === 1 ? r.singular : `${r.singular}s`}</p>
            {r.description && <p className="mt-3 text-[12px] text-ink/50">{r.description}</p>}
          </Link></li>
        ))}
        <li><Link href="/admin/products" className="block h-full border border-line bg-white p-5 hover:border-steel-600"><p className="font-semibold text-navy-900">Product images</p><p className="mt-1 text-[13px] text-ink/55">Managed on each product</p></Link></li>
      </ul>
    </>
  );
}
