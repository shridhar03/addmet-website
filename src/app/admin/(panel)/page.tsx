import Link from "next/link";
import { requireAdmin } from "@/lib/auth/admin";
import { AdminHeader, Panel, StatusBadge, Empty } from "@/components/admin/ui";
import { BarChart } from "@/components/admin/BarChart";
import { formatINR } from "@/lib/money";

export const metadata = { title: "Overview" };
const PAID = ["paid", "processing", "shipped", "delivered"];

function byDay(rows: { created_at: string }[], days = 30) {
  const map = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) map.set(new Date(Date.now() - i * 86400000).toISOString().slice(0, 10), 0);
  for (const r of rows) { const k = r.created_at.slice(0, 10); if (map.has(k)) map.set(k, map.get(k)! + 1); }
  return [...map].map(([day, value]) => ({ day: day.slice(5), value }));
}

export default async function Overview() {
  const { supabase } = await requireAdmin();
  const since = new Date(Date.now() - 30 * 86400000).toISOString();
  const count = (t: string, f?: (q: any) => any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    let q = supabase.from(t).select("id", { count: "exact", head: true });
    if (f) q = f(q);
    return q.then((r: { count: number | null }) => r.count ?? 0);
  };
  const [totalEnq, newEnq, products, orders, pending, completed, revenueRows, enq30, ord30, recentEnq, recentOrd, activity] = await Promise.all([
    count("enquiries"), count("enquiries", (q) => q.eq("status", "new")), count("products"), count("orders"),
    count("orders", (q) => q.in("status", ["paid", "processing", "shipped"])), count("orders", (q) => q.eq("status", "delivered")),
    supabase.from("orders").select("total_paise").in("status", PAID).not("paid_at", "is", null),
    supabase.from("enquiries").select("created_at").gte("created_at", since),
    supabase.from("orders").select("created_at").gte("created_at", since),
    supabase.from("enquiries").select("id,reference,full_name,company_name,status,created_at").order("created_at", { ascending: false }).limit(6),
    supabase.from("orders").select("id,order_number,email,status,total_paise,created_at").order("created_at", { ascending: false }).limit(6),
    supabase.from("activity_logs").select("id,action,entity,entity_id,created_at").order("created_at", { ascending: false }).limit(8),
  ]);
  const revenue = (revenueRows.data ?? []).reduce((s, r) => s + Number(r.total_paise), 0);
  const stats = [
    { l: "Total enquiries", v: totalEnq, href: "/admin/enquiries" }, { l: "New enquiries", v: newEnq, href: "/admin/enquiries?status=new" },
    { l: "Products", v: products, href: "/admin/products" }, { l: "Total orders", v: orders, href: "/admin/orders" },
    { l: "Pending fulfilment", v: pending, href: "/admin/orders?status=paid" }, { l: "Completed orders", v: completed, href: "/admin/orders?status=delivered" },
    { l: "Verified revenue", v: formatINR(revenue), href: "/admin/orders" },
  ];
  return (
    <>
      <AdminHeader title="Overview" description="Revenue counts only orders whose payment was verified with Razorpay." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {stats.map((s) => (
          <Link key={s.l} href={s.href} className="border border-line bg-white p-4 transition-colors hover:border-steel-600">
            <p className="text-[12px] text-ink/55">{s.l}</p><p className="mt-2 text-2xl font-semibold text-navy-900">{s.v}</p>
          </Link>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title={`Enquiries · last 30 days (${enq30.data?.length ?? 0})`}><BarChart data={byDay(enq30.data ?? [])} label="Enquiries per day" /></Panel>
        <Panel title={`Orders · last 30 days (${ord30.data?.length ?? 0})`}><BarChart data={byDay(ord30.data ?? [])} label="Orders per day" color="#d9a72e" /></Panel>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Recent enquiries">
          {recentEnq.data?.length ? <ul className="divide-y divide-line">{recentEnq.data.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 py-2.5"><Link href={`/admin/enquiries/${e.id}`} className="min-w-0"><span className="block truncate text-[14px] font-medium text-navy-900">{e.full_name}</span><span className="block truncate text-[12px] text-ink/50">{e.company_name || e.reference}</span></Link><StatusBadge status={e.status} /></li>
          ))}</ul> : <Empty>No enquiries yet.</Empty>}
        </Panel>
        <Panel title="Recent orders">
          {recentOrd.data?.length ? <ul className="divide-y divide-line">{recentOrd.data.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-3 py-2.5"><Link href={`/admin/orders/${o.id}`} className="min-w-0"><span className="block text-[14px] font-medium text-navy-900">{o.order_number}</span><span className="block truncate text-[12px] text-ink/50">{formatINR(o.total_paise)} · {o.email}</span></Link><StatusBadge status={o.status} /></li>
          ))}</ul> : <Empty>No orders yet.</Empty>}
        </Panel>
        <Panel title="Recent admin activity">
          {activity.data?.length ? <ul className="divide-y divide-line">{activity.data.map((a) => (
            <li key={a.id} className="py-2.5 text-[13px]"><span className="font-medium capitalize text-navy-900">{a.action.replace(/_/g, " ")}</span> <span className="text-ink/60">{a.entity}</span><span className="block text-[12px] text-ink/45">{new Date(a.created_at).toLocaleString("en-IN")}</span></li>
          ))}</ul> : <Empty>No activity yet.</Empty>}
        </Panel>
      </div>
    </>
  );
}
