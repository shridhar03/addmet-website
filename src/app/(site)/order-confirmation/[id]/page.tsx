import { notFound } from "next/navigation";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { PageHeader } from "@/components/ui/Section";
import { ButtonLink } from "@/components/ui/Button";
import { createServiceClient } from "@/lib/supabase/service";
import { isSupabaseConfigured } from "@/lib/env";
import { formatINR } from "@/lib/money";
import { pageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({ title: "Order Confirmation", description: "Your order status.", path: "/order-confirmation", noindex: true });

/**
 * The order UUID is an unguessable capability link. Only non-sensitive
 * order details are shown here (no addresses or payment details).
 */
export default async function OrderConfirmationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isSupabaseConfigured || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = createServiceClient();
  const { data: order } = await db
    .from("orders")
    .select("order_number,status,subtotal_paise,tax_paise,shipping_paise,total_paise,created_at,order_items(product_name,variant_name,quantity,line_total_paise)")
    .eq("id", id)
    .maybeSingle();
  if (!order) notFound();

  const paid = ["paid", "processing", "shipped", "delivered"].includes(order.status);
  const failed = ["payment_failed", "cancelled"].includes(order.status);
  const Icon = paid ? CheckCircle2 : failed ? XCircle : Clock;
  return (
    <>
      <PageHeader eyebrow="Order" title={paid ? "Thank you — your order is confirmed." : failed ? "Payment was not completed." : "We're confirming your payment."} intro={`Order ${order.order_number}`} />
      <section className="py-16">
        <div className="container-x max-w-3xl">
          <div className="border border-line bg-white p-8">
            <div className="flex items-center gap-3"><Icon aria-hidden className={`size-7 ${paid ? "text-green-700" : failed ? "text-red-700" : "text-gold-500"}`} /><p className="font-semibold text-navy-900">Status: {order.status.replace(/_/g, " ")}</p></div>
            {!paid && !failed && <p className="mt-3 text-[14px] text-ink/65">Payment confirmation from the gateway can take a minute. Refresh this page shortly.</p>}
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {order.order_items.map((i, n) => <li key={n} className="flex justify-between gap-4 py-3 text-[15px]"><span>{i.product_name}{i.variant_name ? ` · ${i.variant_name}` : ""} × {i.quantity}</span><span>{formatINR(i.line_total_paise)}</span></li>)}
            </ul>
            <dl className="mt-5 grid gap-2 text-[15px]">
              <div className="flex justify-between"><dt className="text-ink/60">Subtotal</dt><dd>{formatINR(order.subtotal_paise)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink/60">GST</dt><dd>{formatINR(order.tax_paise)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink/60">Shipping</dt><dd>{formatINR(order.shipping_paise)}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 text-lg font-semibold"><dt>Total</dt><dd>{formatINR(order.total_paise)}</dd></div>
            </dl>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/account" variant="outline-dark">Order history</ButtonLink>
            {failed ? <ButtonLink href="/cart">Return to cart</ButtonLink> : <ButtonLink href="/products">Continue shopping</ButtonLink>}
          </div>
        </div>
      </section>
    </>
  );
}
