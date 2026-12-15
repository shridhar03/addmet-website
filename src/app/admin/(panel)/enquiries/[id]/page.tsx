import Link from "next/link";
import { notFound } from "next/navigation";
import { Paperclip } from "lucide-react";
import { requireAdmin } from "@/lib/auth/admin";
import { AdminHeader, Panel, StatusBadge } from "@/components/admin/ui";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { addEnquiryNote, updateEnquiryStatus } from "../../../actions";
import { STATUSES } from "@/lib/admin/enquiries";

export const metadata = { title: "Enquiry" };

export default async function EnquiryDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { data: e } = await supabase.from("enquiries").select("*").eq("id", id).maybeSingle();
  if (!e) notFound();
  const { data: notes } = await supabase.from("enquiry_notes").select("id,body,created_at").eq("enquiry_id", id).order("created_at", { ascending: false });
  // Private bucket: generate a short-lived signed URL (admin-only via storage RLS)
  const attachment = e.attachment_path ? (await supabase.storage.from("enquiry-attachments").createSignedUrl(e.attachment_path, 600)).data?.signedUrl : null;
  const rows: [string, string | null][] = [["Reference", e.reference], ["Name", e.full_name], ["Company", e.company_name], ["Email", e.email], ["Phone", e.phone], ["Interested in", e.interest], ["Type", e.enquiry_type], ["Quantity", e.quantity], ["Submitted from", e.source_page], ["Received", new Date(e.created_at).toLocaleString("en-IN")]];
  return (
    <>
      <p className="mb-2 text-[13px]"><Link href="/admin/enquiries" className="text-steel-600 hover:underline">← Enquiries</Link></p>
      <AdminHeader title={e.full_name} description={e.company_name ?? undefined} actions={<StatusBadge status={e.status} />} />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid content-start gap-6">
          <Panel title="Message"><p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink/85">{e.message}</p>
            {attachment && <a href={attachment} target="_blank" rel="noopener" className="mt-4 inline-flex items-center gap-2 text-[14px] font-semibold text-steel-600"><Paperclip className="size-4" />Open attachment (link valid 10 min)</a>}
          </Panel>
          <Panel title="Internal notes">
            <ActionForm action={addEnquiryNote.bind(null, id)} resetOnSuccess className="grid gap-2">
              <label htmlFor="body" className="sr-only">New note</label>
              <textarea id="body" name="body" rows={3} required maxLength={5000} className="field" placeholder="Add an internal note (not visible to the customer)" />
              <SubmitButton className="w-fit">Add note</SubmitButton>
            </ActionForm>
            <ul className="mt-5 grid gap-3">
              {notes?.map((n) => <li key={n.id} className="border-l-2 border-gold-500 bg-mist px-4 py-3"><p className="whitespace-pre-wrap text-[14px]">{n.body}</p><p className="mt-1 text-[12px] text-ink/50">{new Date(n.created_at).toLocaleString("en-IN")}</p></li>)}
            </ul>
          </Panel>
        </div>
        <div className="grid content-start gap-6">
          <Panel title="Status">
            <ActionForm action={updateEnquiryStatus.bind(null, id)} className="flex gap-2">
              <label htmlFor="status" className="sr-only">Status</label>
              <select id="status" name="status" defaultValue={e.status} className="field py-2">{STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}</select>
              <SubmitButton>Update</SubmitButton>
            </ActionForm>
          </Panel>
          <Panel title="Details">
            <dl className="grid gap-3 text-[14px]">{rows.map(([k, v]) => <div key={k} className="grid grid-cols-[120px_1fr] gap-2"><dt className="text-ink/55">{k}</dt><dd className="break-words">{k === "Email" && v ? <a href={`mailto:${v}`} className="text-steel-600">{v}</a> : k === "Phone" && v ? <a href={`tel:${v}`} className="text-steel-600">{v}</a> : v || "—"}</dd></div>)}</dl>
          </Panel>
        </div>
      </div>
    </>
  );
}
