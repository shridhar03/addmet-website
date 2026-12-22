import Link from "next/link";
import { requireAdmin } from "@/lib/auth/admin";
import { AdminHeader } from "@/components/admin/ui";
import { resources } from "@/lib/admin/resources";
import { countRows } from "@/lib/admin/rows";

export const metadata = { title: "Website content" };

export default async function ContentIndex() {
  await requireAdmin();
  const counts = await Promise.all(resources.map((r) => countRows(r)));
  return (
    <>
      <AdminHeader title="Website content" description="Edit services, industries, certifications, downloads, gallery, page text and contact details." />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {resources.map((r, i) => (
          <li key={r.key}><Link href={`/admin/content/${r.key}`} className="block h-full border border-line bg-white p-5 transition-colors hover:border-steel-600">
            <p className="font-semibold text-navy-900">{r.label}</p><p className="mt-1 text-[13px] text-ink/55">{counts[i]} {counts[i] === 1 ? r.singular : `${r.singular}s`}</p>
            {r.description && <p className="mt-3 text-[12px] text-ink/50">{r.description}</p>}
          </Link></li>
        ))}
      </ul>
    </>
  );
}
