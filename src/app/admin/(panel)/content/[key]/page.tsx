import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth/admin";
import { getResource } from "@/lib/admin/resources";
import { listRows } from "@/lib/admin/rows";
import { publicAssetUrl } from "@/lib/assets";
import { AdminHeader, LinkButton, StatusBadge, Empty, th, td } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteResource } from "../../../actions";

export default async function ResourceList({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const res = getResource(key);
  if (!res) notFound();
  await requireAdmin();
  const data = await listRows(res);
  const thumb = (row: Record<string, unknown>) => {
    const imgs = row.images as { src: string }[] | undefined;
    const p = imgs?.[0]?.src ?? (row.storage_path as string | undefined) ?? (row.image_path as string | undefined);
    return publicAssetUrl(p);
  };
  const hasThumbs = res.fields.some((f) => f.type === "images" || f.type === "image");
  const cell = (v: unknown) => typeof v === "boolean" ? (v ? "Yes" : "No") : v == null || v === "" ? "—" : String(v);
  return (
    <>
      <p className="mb-2 text-[13px]"><Link href="/admin/content" className="text-steel-600 hover:underline">← Website content</Link></p>
      <AdminHeader title={res.label} description={res.description} actions={<LinkButton href={`/admin/content/${key}/new`} primary><Plus className="size-4" />Add {res.singular}</LinkButton>} />
      <div className="overflow-x-auto border border-line bg-white">
        {data?.length ? (
          <table className="w-full min-w-[640px]">
            <thead className="border-b border-line bg-mist"><tr>{hasThumbs && <th className={th}><span className="sr-only">Photo</span></th>}{res.columns.map((c) => <th key={c} className={th}>{c.replace(/_/g, " ")}</th>)}<th className={th}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-line">
              {data.map((row: Record<string, unknown>) => {
                const id = String(row[res.idField]);
                return (
                  <tr key={id} className="hover:bg-mist/60">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {hasThumbs && <td className={`${td} w-16`}>{thumb(row) ? <img src={thumb(row)!} alt="" className="size-12 border border-line object-cover" /> : <span className="grid size-12 place-items-center border border-dashed border-line text-[10px] text-ink/40">No photo</span>}</td>}
                    {res.columns.map((c, i) => <td key={c} className={td}>{c === "status" ? <StatusBadge status={String(row[c])} /> : i === 0 ? <Link href={`/admin/content/${key}/${encodeURIComponent(id)}`} className="font-medium text-steel-600 hover:underline">{cell(row[c])}</Link> : cell(row[c])}</td>)}
                    <td className={`${td} text-right`}><ConfirmButton action={deleteResource.bind(null, key, id)} title={`Delete this ${res.singular}?`} body={res.key === "services" ? "The service, its product page and its photos will be removed from the website. This cannot be undone." : "This cannot be undone."}>Delete</ConfirmButton></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : <Empty>Nothing here yet.</Empty>}
      </div>
    </>
  );
}
