import Link from "next/link";
import { Download } from "lucide-react";
import { requireAdmin } from "@/lib/auth/admin";
import { STATUSES, enquiryWhere, type EnquiryFilters } from "@/lib/admin/enquiries";
import { one, query } from "@/lib/db/mysql";
import { AdminHeader, LinkButton, StatusBadge, Empty, th, td } from "@/components/admin/ui";

export const metadata = { title: "Enquiries" };
type SP = Promise<EnquiryFilters>;
const PAGE = 25;

export default async function EnquiriesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  await requireAdmin();
  const page = Math.max(1, Number(sp.page) || 1);
  const { where, params } = enquiryWhere(sp);
  type E = { id: string; reference: string; full_name: string; company_name: string | null; email: string; phone: string | null; interest: string | null; enquiry_type: string; status: string; created_at: Date };
  const [data, total] = await Promise.all([
    query<E>(`SELECT id,reference,full_name,company_name,email,phone,interest,enquiry_type,status,created_at FROM enquiries ${where} ORDER BY created_at DESC LIMIT ${PAGE} OFFSET ${(page - 1) * PAGE}`, params),
    one<{ n: number }>(`SELECT COUNT(*) AS n FROM enquiries ${where}`, params),
  ]);
  const count = Number(total?.n ?? 0);
  const qs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && k !== "page") as [string, string][]);
  const pages = Math.max(1, Math.ceil(count / PAGE));
  return (
    <>
      <AdminHeader title="Enquiries" description={`${count} matching enquiries`} actions={<LinkButton href={`/api/admin/enquiries/export?${qs}`}><Download className="size-4" />Export CSV</LinkButton>} />
      <form className="mb-4 grid gap-2 border border-line bg-white p-3 md:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]">
        <input name="q" defaultValue={sp.q} placeholder="Search name, company, email, phone, ref" aria-label="Search" className="field py-2" />
        <select name="status" defaultValue={sp.status ?? ""} aria-label="Status" className="field py-2"><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}</select>
        <select name="type" defaultValue={sp.type ?? ""} aria-label="Type" className="field py-2"><option value="">All types</option>{["general", "quote", "service", "product"].map((s) => <option key={s}>{s}</option>)}</select>
        <input type="date" name="from" defaultValue={sp.from} aria-label="From date" className="field py-2" />
        <input type="date" name="to" defaultValue={sp.to} aria-label="To date" className="field py-2" />
        <button className="min-h-10 rounded-[3px] bg-navy-900 px-4 text-[14px] font-semibold text-white">Filter</button>
      </form>
      <div className="overflow-x-auto border border-line bg-white">
        {data?.length ? (
          <table className="w-full min-w-[860px]">
            <thead className="border-b border-line bg-mist"><tr><th className={th}>Received</th><th className={th}>Customer</th><th className={th}>Contact</th><th className={th}>Interest</th><th className={th}>Type</th><th className={th}>Status</th></tr></thead>
            <tbody className="divide-y divide-line">
              {data.map((e) => (
                <tr key={e.id} className={e.status === "new" ? "bg-gold-400/10 hover:bg-mist/60" : "hover:bg-mist/60"}>
                  <td className={td}><Link href={`/admin/enquiries/${e.id}`} className="font-medium text-steel-600 hover:underline">{new Date(e.created_at).toLocaleDateString("en-IN")}</Link><span className="block font-mono text-[11px] text-ink/45">{e.reference}</span></td>
                  <td className={td}><Link href={`/admin/enquiries/${e.id}`} className="font-medium text-navy-900">{e.full_name}</Link><span className="block text-[12px] text-ink/55">{e.company_name}</span></td>
                  <td className={td}>{e.email}<span className="block text-[12px] text-ink/55">{e.phone}</span></td>
                  <td className={td}>{e.interest || "—"}</td>
                  <td className={`${td} capitalize`}>{e.enquiry_type}</td>
                  <td className={td}><StatusBadge status={e.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty>No enquiries match these filters.</Empty>}
      </div>
      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-[14px]">
          <span className="text-ink/60">Page {page} of {pages}</span>
          <span className="flex gap-2">
            {page > 1 && <LinkButton href={`?${qs}&page=${page - 1}`}>Previous</LinkButton>}
            {page < pages && <LinkButton href={`?${qs}&page=${page + 1}`}>Next</LinkButton>}
          </span>
        </nav>
      )}
    </>
  );
}
