import Link from "next/link";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { requireAdmin } from "@/lib/auth/admin";
import { AdminHeader, LinkButton, Panel, StatusBadge } from "@/components/admin/ui";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { updateOrderStatus } from "../../../actions";
import { formatINR } from "@/lib/money";

export const metadata = { title: "Order" };
type Addr = { full_name: string; line1: string; line2?: string | null; city: string; state: string; postal_code: string; phone?: string; company?: string | null; gstin?: string | null };
const AddressBlock = ({ a }: { a: Addr }) => (
  <address className="text-[14px] not-italic leading-relaxed">{a.full_name}{a.company && <><br />{a.company}</>}<br />{a.line1}{a.line2 && <><br />{a.line2}</>}<br />{a.city}, {a.state} {a.postal_code}<br />{a.phone}{a.gstin && <><br />GSTIN {a.gstin}</>}</address>
);
const NEXT: Record<string, string[]> = { paid: ["processing", "shipped", "cancelled", "refunded"], processing: ["shipped", "cancelled", "refunded"], shipped: ["delivered", "refunded"], delivered: ["refunded"], pending_payment: ["cancelled"], payment_failed: ["cancelled"] };

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { data: o } = await supabase.from("orders").select("*,order_items(*),payments(*),customer:customers(full_name,phone,company_name,gstin)").eq("id", id).maybeSingle();
  if (!o) notFound();
  const options = NEXT[o.status] ?? [];
  return (
    <>
      <p className="mb-2 text-[13px]"><Link href="/admin/orders" className="text-steel-600 hover:underline">← Orders</Link></p>
      <AdminHeader title={`Order ${o.order_number}`} description={`Placed ${new Date(o.created_at).toLocaleString("en-IN")}`} actions={<><StatusBadge status={o.status} /><LinkButton href={`/api/admin/orders/export?id=${o.id}`}><Download className="size-4" />Download</LinkButton></>} />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="grid content-start gap-6">
          <Panel title="Items">
            <table className="w-full text-[14px]"><thead><tr className="text-left text-ink/55"><th className="pb-2 font-medium">Product</th><th className="pb-2 font-medium">Qty</th><th className="pb-2 font-medium">Unit</th><th className="pb-2 text-right font-medium">Total</th></tr></thead>
              <tbody className="divide-y divide-line">{o.order_items.map((i: { id: string; product_name: string; variant_name: string | null; sku: string | null; quantity: number; unit_price_paise: number; gst_rate: number; line_total_paise: number }) => (
                <tr key={i.id}><td className="py-2">{i.product_name}{i.variant_name && ` · ${i.variant_name}`}<span className="block font-mono text-[11px] text-ink/45">{i.sku} · GST {i.gst_rate}%</span></td><td>{i.quantity}</td><td>{formatINR(i.unit_price_paise)}</td><td className="text-right">{formatINR(i.line_total_paise)}</td></tr>
              ))}</tbody></table>
            <dl className="mt-4 grid gap-1 border-t border-line pt-3 text-[14px]">
              {[["Subtotal", o.subtotal_paise], ["GST", o.tax_paise], ["Shipping", o.shipping_paise]].map(([k, v]) => <div key={k as string} className="flex justify-between"><dt className="text-ink/60">{k}</dt><dd>{formatINR(v as number)}</dd></div>)}
              <div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd>{formatINR(o.total_paise)}</dd></div>
            </dl>
          </Panel>
          <Panel title="Payments">
            {o.payments.length ? <ul className="divide-y divide-line text-[14px]">{o.payments.map((p: { id: string; razorpay_payment_id: string | null; razorpay_order_id: string; status: string; amount_paise: number; method: string | null; verified_signature: boolean; error_description: string | null; created_at: string }) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span><span className="font-mono text-[12px]">{p.razorpay_payment_id ?? p.razorpay_order_id}</span><span className="block text-[12px] text-ink/55">{p.method ?? "—"} · {new Date(p.created_at).toLocaleString("en-IN")}{p.verified_signature ? " · signature verified" : ""}{p.error_description ? ` · ${p.error_description}` : ""}</span></span><span className="flex items-center gap-2">{formatINR(p.amount_paise)}<StatusBadge status={p.status} /></span></li>
            ))}</ul> : <p className="text-[14px] text-ink/55">No payment records.</p>}
          </Panel>
          {o.notes && <Panel title="Customer notes"><p className="whitespace-pre-wrap text-[14px]">{o.notes}</p></Panel>}
        </div>
        <div className="grid content-start gap-6">
          <Panel title="Fulfilment status">
            {options.length ? (
              <ActionForm action={updateOrderStatus.bind(null, id)} className="flex gap-2">
                <label htmlFor="status" className="sr-only">New status</label>
                <select id="status" name="status" className="field py-2">{options.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}</select>
                <SubmitButton>Update</SubmitButton>
              </ActionForm>
            ) : <p className="text-[14px] text-ink/60">No further status changes available.</p>}
          </Panel>
          <Panel title="Customer"><p className="text-[14px]"><a href={`mailto:${o.email}`} className="text-steel-600">{o.email}</a></p></Panel>
          <Panel title="Billing address"><AddressBlock a={o.billing_address} /></Panel>
          <Panel title="Shipping address"><AddressBlock a={o.shipping_address} /></Panel>
        </div>
      </div>
    </>
  );
}
