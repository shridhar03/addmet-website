import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle, Paperclip } from "lucide-react";
import { json, one, query } from "@/lib/db/mysql";
import { requireAdmin } from "@/lib/auth/admin";
import { AdminHeader, Panel, StatusBadge } from "@/components/admin/ui";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { addEnquiryNote, deleteEnquiry, updateEnquiryStatus } from "../../../actions";
import { STATUSES } from "@/lib/admin/enquiries";

export const metadata = { title: "Enquiry" };

export default async function EnquiryDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  type E = Record<string, string | null> & { created_at: Date; requirements: unknown };
  const e = await one<E>("SELECT * FROM enquiries WHERE id = ?", [id]);
  if (!e) notFound();
  const notes = await query<{ id: string; body: string; created_at: Date }>("SELECT id, body, created_at FROM enquiry_notes WHERE enquiry_id = ? ORDER BY created_at DESC", [id]);
  // Private file: served only to a signed-in admin by /api/admin/attachments.
  const attachment = e.attachment_path ? `/api/admin/attachments/${e.attachment_path}` : null;
  const req = json<Record<string, string>>(e.requirements, {});
  const reqLabels: Record<string, string> = { material: "Material", part_size: "Part size", thickness: "Thickness", purpose: "Purpose", needed_by: "Needed by" };
  const rows: [string, string | null][] = [["Reference", e.reference], ["Name", e.full_name], ["Company", e.company_name], ["Email", e.email], ["Phone", e.phone], ["Interested in", e.interest], ["Type", e.enquiry_type], ["Quantity", e.quantity],
    ...Object.entries(req).map(([k, v]) => [reqLabels[k] ?? k, v] as [string, string]),
    ["Submitted from", e.source_page], ["Consent notice", e.consent_version], ["Received", new Date(e.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })]];
  const digits = (e.phone ?? "").replace(/[^0-9]/g, "");
  const wa = digits ? `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}?text=${encodeURIComponent(`Hello ${e.full_name}, thank you for your enquiry (${e.reference}) with ADD MET Surface Technology.`)}` : null;
  return (
    <>
      <p className="mb-2 text-[13px]"><Link href="/admin/enquiries" className="text-steel-600 hover:underline">← Enquiries</Link></p>
      <AdminHeader title={e.full_name ?? ""} description={e.company_name ?? undefined} actions={<>
        <StatusBadge status={e.status ?? "new"} />
        {wa && <a href={wa} target="_blank" rel="noopener" className="inline-flex min-h-10 items-center gap-2 rounded-[3px] bg-[#25D366] px-4 text-[14px] font-semibold text-white hover:brightness-95"><MessageCircle className="size-4" />Reply on WhatsApp</a>}
      </>} />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid content-start gap-6">
          <Panel title="Message"><p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink/85">{e.message}</p>
            {attachment && <a href={attachment} target="_blank" rel="noopener" className="mt-4 inline-flex items-center gap-2 text-[14px] font-semibold text-steel-600"><Paperclip className="size-4" />Open attachment</a>}
          </Panel>
          <Panel title="Internal notes">
            <ActionForm action={addEnquiryNote.bind(null, id)} resetOnSuccess className="grid gap-2">
              <label htmlFor="body" className="sr-only">New note</label>
              <textarea id="body" name="body" rows={3} required maxLength={5000} className="field" placeholder="Add an internal note (not visible to the customer)" />
              <SubmitButton className="w-fit">Add note</SubmitButton>
            </ActionForm>
            <ul className="mt-5 grid gap-3">
              {notes.map((n) => <li key={n.id} className="border-l-2 border-gold-500 bg-mist px-4 py-3"><p className="whitespace-pre-wrap text-[14px]">{n.body}</p><p className="mt-1 text-[12px] text-ink/50">{new Date(n.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p></li>)}
            </ul>
          </Panel>
        </div>
        <div className="grid content-start gap-6">
          <Panel title="Status">
            <ActionForm action={updateEnquiryStatus.bind(null, id)} className="flex gap-2">
              <label htmlFor="status" className="sr-only">Status</label>
              <select id="status" name="status" defaultValue={e.status ?? "new"} className="field py-2">{STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}</select>
              <SubmitButton>Update</SubmitButton>
            </ActionForm>
          </Panel>
          <Panel title="Delete">
            <p className="mb-3 text-[14px] text-ink/70">Use this when the person asks for their data to be deleted.</p>
            <ConfirmButton action={deleteEnquiry.bind(null, id)} title="Delete this enquiry?" body="This permanently removes the enquiry, its notes and its attachment. It cannot be undone." redirectTo="/admin/enquiries">Delete enquiry</ConfirmButton>
          </Panel>
          <Panel title="Details">
            <dl className="grid gap-3 text-[14px]">{rows.map(([k, v]) => <div key={k} className="grid grid-cols-[120px_1fr] gap-2"><dt className="text-ink/55">{k}</dt><dd className="break-words">{k === "Email" && v ? <a href={`mailto:${v}`} className="text-steel-600">{v}</a> : k === "Phone" && v ? <a href={`tel:${v}`} className="text-steel-600">{v}</a> : v || "—"}</dd></div>)}</dl>
          </Panel>
        </div>
      </div>
    </>
  );
}
