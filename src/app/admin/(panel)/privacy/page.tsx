import Link from "next/link";
import { requireAdmin } from "@/lib/auth/admin";
import { query } from "@/lib/db/mysql";
import { AdminHeader, Empty, Panel, StatusBadge } from "@/components/admin/ui";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { ENQUIRY_RETENTION_MONTHS, PRIVACY_REPLY_DAYS, PRIVACY_REQUEST_TYPES, type PrivacyRequestType } from "@/lib/privacy";
import { resolvePrivacyRequest } from "../../actions";

export const metadata = { title: "Privacy requests" };
const day = (d: Date) => d.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" });

type R = { id: string; reference: string; request_type: PrivacyRequestType; full_name: string; email: string; enquiry_reference: string | null; details: string | null; status: string; outcome: string | null; created_at: Date; resolved_at: Date | null };
type E = { id: string; reference: string; full_name: string; email: string; created_at: Date };

export default async function PrivacyRequests() {
  await requireAdmin();
  const [requests, matches, old] = await Promise.all([
    query<R>("SELECT * FROM privacy_requests ORDER BY status = 'open' DESC, created_at DESC LIMIT 200"),
    query<E>(
      `SELECT DISTINCT e.id, e.reference, e.full_name, e.email, e.created_at FROM enquiries e
         JOIN privacy_requests p ON p.status = 'open' AND (e.email = p.email OR e.reference = p.enquiry_reference) ORDER BY e.created_at DESC`),
    query<E>(
      `SELECT e.id, e.reference, e.full_name, e.email, e.created_at FROM enquiries e
        WHERE e.status <> 'converted' AND e.updated_at < UTC_TIMESTAMP() - INTERVAL ? MONTH
          AND NOT EXISTS (SELECT 1 FROM enquiry_notes n WHERE n.enquiry_id = e.id AND n.created_at >= UTC_TIMESTAMP() - INTERVAL ? MONTH)
        ORDER BY e.created_at LIMIT 200`, [ENQUIRY_RETENTION_MONTHS, ENQUIRY_RETENTION_MONTHS]),
  ]);
  const now = Date.now();
  return (
    <>
      <AdminHeader title="Privacy requests" description={`People asking to see, correct or delete their data, or complaining about its use. The privacy notice promises a reply within ${PRIVACY_REPLY_DAYS} days.`} />
      <div className="grid gap-6">
        {requests.length === 0 && <Panel><Empty>No privacy requests yet.</Empty></Panel>}
        {requests.map((r) => {
          const due = new Date(r.created_at.getTime() + PRIVACY_REPLY_DAYS * 86400000);
          const found = matches.filter((e) => e.email.toLowerCase() === r.email.toLowerCase() || e.reference === r.enquiry_reference);
          return (
            <Panel key={r.id} title={`${PRIVACY_REQUEST_TYPES[r.request_type]} · ${r.reference}`}>
              <div className="flex flex-wrap items-center gap-3 text-[14px]">
                <StatusBadge status={r.status} />
                <span>{r.full_name} · <a href={`mailto:${r.email}?subject=${encodeURIComponent(`Your privacy request ${r.reference}`)}`} className="text-steel-600">{r.email}</a></span>
                <span className="text-ink/60">Received {day(r.created_at)}</span>
                {r.status === "open" && <span className={due.getTime() < now ? "font-semibold text-red-700" : "text-ink/60"}>{due.getTime() < now ? "Overdue since" : "Reply by"} {day(due)}</span>}
              </div>
              {r.details && <p className="mt-3 whitespace-pre-wrap text-[14px] text-ink/85">{r.details}</p>}
              {r.status === "open" ? (
                <>
                  <div className="mt-4 text-[14px]">
                    <p className="font-semibold text-navy-900">Matching enquiries</p>
                    {found.length
                      ? <ul className="mt-1">{found.map((e) => <li key={e.id}><Link href={`/admin/enquiries/${e.id}`} className="text-steel-600 hover:underline">{e.reference}</Link> · {e.full_name} · {e.email}</li>)}</ul>
                      : <p className="mt-1 text-ink/60">None with this email{r.enquiry_reference ? ` or reference (${r.enquiry_reference})` : ""}.</p>}
                    <p className="mt-2 text-ink/60">Before sharing or deleting anything, email the address saved on the enquiry and ask them to confirm. Anyone could have typed it into the form.</p>
                  </div>
                  <ActionForm action={resolvePrivacyRequest.bind(null, r.id)} className="mt-4 grid gap-2">
                    <label htmlFor={`o-${r.id}`} className="label">What you did</label>
                    <textarea id={`o-${r.id}`} name="outcome" rows={2} required maxLength={2000} className="field" placeholder="e.g. Confirmed by email, deleted the enquiry and told them" />
                    <div className="flex flex-wrap items-center gap-2">
                      <select name="status" aria-label="Result" defaultValue="done" className="field w-auto py-2"><option value="done">Done</option><option value="declined">Declined (say why above)</option></select>
                      <SubmitButton>Close request</SubmitButton>
                    </div>
                  </ActionForm>
                </>
              ) : <p className="mt-3 text-[14px] text-ink/70">{r.resolved_at && `${day(r.resolved_at)}: `}{r.outcome}</p>}
            </Panel>
          );
        })}
        <Panel title={`Enquiries due for deletion (${old.length})`}>
          <p className="text-[14px] text-ink/70">The privacy notice says enquiries that did not become a job are deleted {ENQUIRY_RETENTION_MONTHS} months after the last activity. Open each one and choose Delete enquiry.</p>
          {old.length > 0 && <ul className="mt-3 text-[14px]">{old.map((e) => <li key={e.id}><Link href={`/admin/enquiries/${e.id}`} className="text-steel-600 hover:underline">{e.reference}</Link> · {e.full_name} · {day(e.created_at)}</li>)}</ul>}
        </Panel>
      </div>
    </>
  );
}
