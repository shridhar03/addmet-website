import Link from "next/link";
import { requireAdmin } from "@/lib/auth/admin";
import { AdminHeader, StatusBadge, Empty, th, td } from "@/components/admin/ui";
import { formatINR } from "@/lib/money";

export const metadata = { title: "Orders" };
const STATUSES = ["pending_payment", "paid", "processing", "shipped", "delivered", "cancelled", "refunded", "payment_failed"];

export default async function OrdersAdmin({ searchParams }: { searchParams: Promise<{ status?: string; from?: string; to?: string; q?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  let q = supabase.from("orders").select("id,order_number,email,status,total_paise,created_at,paid_at,billing_address").order("created_at", { ascending: false }).limit(200);
  if (sp.status && STATUSES.includes(sp.status)) q = q.eq("status", sp.status);
  if (sp.from) q = q.gte("created_at", sp.from);
  if (sp.to) q = q.lte("created_at", `${sp.to}T23:59:59`);
  if (sp.q) { const t = sp.q.replace(/[%_,()]/g, " ").trim(); if (t) q = q.or(`order_number.ilike.%${t}%,email.ilike.%${t}%`); }
  const { data } = await q;
  return (
    <>
      <AdminHeader title="Orders" description="Payment status is set only by verified Razorpay events. You control fulfilment." />
      <form className="mb-4 grid gap-2 border border-line bg-white p-3 md:grid-cols-[2fr_1fr_1fr_1fr_auto]">
        <input name="q" defaultValue={sp.q} placeholder="Order number or email" aria-label="Search" className="field py-2" />
        <select name="status" defaultValue={sp.status ?? ""} aria-label="Status" className="field py-2"><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}</select>
        <input type="date" name="from" defaultValue={sp.from} aria-label="From date" className="field py-2" />
        <input type="date" name="to" defaultValue={sp.to} aria-label="To date" className="field py-2" />
        <button className="min-h-10 rounded-[3px] bg-navy-900 px-4 text-[14px] font-semibold text-white">Filter</button>
      </form>
      <div className="overflow-x-auto border border-line bg-white">
        {data?.length ? (
          <table className="w-full min-w-[760px]">
            <thead className="border-b border-line bg-mist"><tr><th className={th}>Order</th><th className={th}>Date</th><th className={th}>Customer</th><th className={th}>Total</th><th className={th}>Status</th></tr></thead>
            <tbody className="divide-y divide-line">
              {data.map((o) => (
                <tr key={o.id} className="hover:bg-mist/60">
                  <td className={td}><Link href={`/admin/orders/${o.id}`} className="font-medium text-steel-600 hover:underline">{o.order_number}</Link></td>
                  <td className={td}>{new Date(o.created_at).toLocaleDateString("en-IN")}</td>
                  <td className={td}>{(o.billing_address as { full_name?: string })?.full_name}<span className="block text-[12px] text-ink/55">{o.email}</span></td>
                  <td className={td}>{formatINR(o.total_paise)}</td>
                  <td className={td}><StatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty>No orders match.</Empty>}
      </div>
    </>
  );
}
