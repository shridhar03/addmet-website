import Link from "next/link";
import { Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth/admin";
import { AdminHeader, Panel, StatusBadge, Empty, LinkButton } from "@/components/admin/ui";
import { BarChart } from "@/components/admin/BarChart";
import { one, query } from "@/lib/db/mysql";

export const metadata = { title: "Overview" };
const IST = { timeZone: "Asia/Kolkata" } as const;

function byDay(rows: { day: string; n: number }[], days = 30) {
  const map = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) map.set(new Date(Date.now() - i * 86400000).toISOString().slice(0, 10), 0);
  for (const r of rows) if (map.has(r.day)) map.set(r.day, Number(r.n));
  return [...map].map(([day, value]) => ({ day: day.slice(5), value }));
}

export default async function Overview() {
  await requireAdmin();
  const n = async (sql: string) => Number((await one<{ n: number }>(sql))?.n ?? 0);
  const [totalEnq, newEnq, week, services, photos, openPrivacy, perDay, recentEnq, activity] = await Promise.all([
    n("SELECT COUNT(*) AS n FROM enquiries"),
    n("SELECT COUNT(*) AS n FROM enquiries WHERE status = 'new'"),
    n("SELECT COUNT(*) AS n FROM enquiries WHERE created_at > UTC_TIMESTAMP() - INTERVAL 7 DAY"),
    n("SELECT COUNT(*) AS n FROM services WHERE status = 'published' AND is_verified = 1"),
    n("SELECT COALESCE(SUM(JSON_LENGTH(images)), 0) AS n FROM services"),
    n("SELECT COUNT(*) AS n FROM privacy_requests WHERE status = 'open'"),
    query<{ day: string; n: number }>("SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day, COUNT(*) AS n FROM enquiries WHERE created_at > UTC_TIMESTAMP() - INTERVAL 30 DAY GROUP BY day"),
    query<{ id: string; reference: string; full_name: string; company_name: string | null; status: string; created_at: Date }>(
      "SELECT id, reference, full_name, company_name, status, created_at FROM enquiries ORDER BY created_at DESC LIMIT 8"),
    query<{ id: number; action: string; entity: string; created_at: Date }>("SELECT id, action, entity, created_at FROM activity_logs ORDER BY id DESC LIMIT 8"),
  ]);
  const stats = [
    { l: "New enquiries", v: newEnq, href: "/admin/enquiries?status=new", hot: newEnq > 0 },
    { l: "Enquiries this week", v: week, href: "/admin/enquiries" },
    { l: "All enquiries", v: totalEnq, href: "/admin/enquiries" },
    { l: "Services on the website", v: services, href: "/admin/content/services" },
    { l: "Service photos", v: photos, href: "/admin/content/services" },
  ];
  const total30 = perDay.reduce((s, r) => s + Number(r.n), 0);
  return (
    <>
      <AdminHeader title="Overview" description="Enquiries, services and recent activity at a glance."
        actions={<LinkButton href="/admin/content/services/new" primary><Plus className="size-4" />Add a service</LinkButton>} />
      {openPrivacy > 0 && (
        <Link href="/admin/privacy" className="mb-4 block border-l-2 border-gold-500 bg-gold-400/10 px-5 py-4 text-[14px] font-medium text-navy-900 hover:underline">
          {openPrivacy} privacy {openPrivacy === 1 ? "request is" : "requests are"} waiting for a reply →
        </Link>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((s) => (
          <Link key={s.l} href={s.href} className={`border bg-white p-4 transition-colors hover:border-steel-600 ${s.hot ? "border-gold-500" : "border-line"}`}>
            <p className="text-[12px] text-ink/55">{s.l}</p><p className="mt-2 text-2xl font-semibold text-navy-900">{s.v}</p>
          </Link>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title={`Enquiries · last 30 days (${total30})`} className="lg:col-span-2"><BarChart data={byDay(perDay)} label="Enquiries per day" /></Panel>
        <Panel title="Recent admin activity">
          {activity.length ? <ul className="divide-y divide-line">{activity.map((a) => (
            <li key={a.id} className="py-2.5 text-[13px]"><span className="font-medium capitalize text-navy-900">{a.action.replace(/_/g, " ")}</span> <span className="text-ink/60">{a.entity.replace(/_/g, " ")}</span><span className="block text-[12px] text-ink/45">{a.created_at.toLocaleString("en-IN", IST)}</span></li>
          ))}</ul> : <Empty>No activity yet.</Empty>}
        </Panel>
      </div>
      <Panel title="Latest enquiries" className="mt-6">
        {recentEnq.length ? <ul className="divide-y divide-line">{recentEnq.map((e) => (
          <li key={e.id} className="flex items-center justify-between gap-3 py-2.5">
            <Link href={`/admin/enquiries/${e.id}`} className="min-w-0"><span className="block truncate text-[14px] font-medium text-navy-900">{e.full_name}</span><span className="block truncate text-[12px] text-ink/50">{e.company_name || e.reference} · {e.created_at.toLocaleString("en-IN", IST)}</span></Link>
            <StatusBadge status={e.status} />
          </li>
        ))}</ul> : <Empty>No enquiries yet.</Empty>}
      </Panel>
    </>
  );
}
