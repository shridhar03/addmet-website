import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/admin";
import { getResource } from "@/lib/admin/resources";
import { getRow } from "@/lib/admin/rows";
import { AdminHeader, LinkButton } from "@/components/admin/ui";
import { ResourceForm } from "@/components/admin/ResourceForm";
import { saveResource } from "../../../../actions";

export default async function ResourceEdit({ params }: { params: Promise<{ key: string; id: string }> }) {
  const { key, id: rawId } = await params;
  const res = getResource(key);
  if (!res) notFound();
  const id = decodeURIComponent(rawId);
  await requireAdmin();
  let value: Record<string, unknown> = {};
  if (id !== "new") {
    const row = await getRow(res, id);
    if (!row) notFound();
    value = row;
  }
  return (
    <>
      <p className="mb-2 text-[13px]"><Link href={`/admin/content/${key}`} className="text-steel-600 hover:underline">← {res.label}</Link></p>
      <AdminHeader title={id === "new" ? `New ${res.singular}` : `Edit ${res.singular}`} actions={key === "services" && id !== "new" && typeof value.slug === "string" ? <LinkButton href={`/products/${value.slug}`}>View on website</LinkButton> : undefined} />
      <ResourceForm fields={res.fields} value={value} action={saveResource.bind(null, key, id === "new" ? null : id)} isNew={id === "new"} />
    </>
  );
}
