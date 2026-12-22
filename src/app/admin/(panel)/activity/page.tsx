import { requireAdmin } from "@/lib/auth/admin";
import { json, query } from "@/lib/db/mysql";
import { AdminHeader, Empty, th, td } from "@/components/admin/ui";

export const metadata = { title: "Activity log" };

export default async function ActivityPage() {
  await requireAdmin();
  const data = await query<{ id: number; action: string; entity: string; entity_id: string | null; details: unknown; created_at: Date }>(
    "SELECT * FROM activity_logs ORDER BY id DESC LIMIT 300");
  return (
    <>
      <AdminHeader title="Activity log" description="Record of sign-ins and changes made in the admin panel (latest 300)." />
      <div className="overflow-x-auto border border-line bg-white">
        {data?.length ? (
          <table className="w-full min-w-[720px]">
            <thead className="border-b border-line bg-mist"><tr><th className={th}>When</th><th className={th}>Action</th><th className={th}>Entity</th><th className={th}>Details</th></tr></thead>
            <tbody className="divide-y divide-line">{data.map((a) => (
              <tr key={a.id}><td className={td}>{a.created_at.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</td><td className={`${td} capitalize`}>{a.action.replace(/_/g, " ")}</td><td className={td}>{a.entity}<span className="block font-mono text-[11px] text-ink/45">{a.entity_id}</span></td><td className={`${td} font-mono text-[12px] text-ink/60`}>{JSON.stringify(json(a.details, {}))}</td></tr>
            ))}</tbody>
          </table>
        ) : <Empty>No activity recorded yet.</Empty>}
      </div>
    </>
  );
}
