"use client";
import Image from "next/image";
import Link from "next/link";
import { Minus, Package, Plus, Trash2 } from "lucide-react";
import { useCart } from "./CartProvider";
import { ButtonLink } from "@/components/ui/Button";
import { computeTotals, formatINR } from "@/lib/money";

export function OrderSummary({ compact = false }: { compact?: boolean }) {
  const { items } = useCart();
  const t = computeTotals(items);
  return (
    <dl className="grid gap-3 text-[15px]">
      <div className="flex justify-between"><dt className="text-ink/65">Subtotal</dt><dd>{formatINR(t.subtotal)}</dd></div>
      <div className="flex justify-between"><dt className="text-ink/65">GST</dt><dd>{formatINR(t.tax)}</dd></div>
      <div className="flex justify-between"><dt className="text-ink/65">Shipping</dt><dd>{t.shipping ? formatINR(t.shipping) : "Free"}</dd></div>
      <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold text-navy-900"><dt>Total</dt><dd>{formatINR(t.total)}</dd></div>
      {!compact && <p className="text-[12px] text-ink/50">Final prices are confirmed by our server at checkout.</p>}
    </dl>
  );
}

export function CartView() {
  const { items, ready, setQty, remove } = useCart();
  if (!ready) return <p className="text-ink/60">Loading cart…</p>;
  if (!items.length) {
    return (
      <div className="border border-line bg-white p-10 text-center">
        <p className="text-lg text-ink/70">Your cart is empty.</p>
        <ButtonLink href="/products" className="mt-6">Browse products</ButtonLink>
      </div>
    );
  }
  return (
    <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
      <ul className="divide-y divide-line border-y border-line">
        {items.map((i) => (
          <li key={i.productId + (i.variantId ?? "")} className="grid grid-cols-[80px_1fr] gap-4 py-5 sm:grid-cols-[96px_1fr_auto]">
            <div className="relative aspect-square border border-line bg-white">
              {i.image ? <Image src={i.image} alt="" fill sizes="96px" className="object-contain p-1" /> : <Package className="m-auto mt-6 size-8 text-ink/25" aria-hidden />}
            </div>
            <div>
              <Link href={`/products/${i.slug}`} className="font-semibold text-navy-900 hover:text-steel-600">{i.name}</Link>
              {i.variantName && <p className="text-[13px] text-ink/60">{i.variantName}</p>}
              <p className="mt-1 text-[14px] text-ink/70">{formatINR(i.unitPricePaise)} each · GST {i.gstRate}%</p>
              <div className="mt-3 flex items-center gap-3">
                <div className="flex items-center border border-line bg-white" role="group" aria-label={`Quantity for ${i.name}`}>
                  <button type="button" aria-label="Decrease" onClick={() => setQty(i.productId, i.variantId, i.quantity - 1)} className="grid size-10 place-items-center hover:bg-mist"><Minus className="size-3.5" /></button>
                  <span className="w-10 text-center text-[14px]" aria-live="polite">{i.quantity}</span>
                  <button type="button" aria-label="Increase" onClick={() => setQty(i.productId, i.variantId, i.quantity + 1)} className="grid size-10 place-items-center hover:bg-mist"><Plus className="size-3.5" /></button>
                </div>
                <button type="button" onClick={() => remove(i.productId, i.variantId)} className="inline-flex min-h-10 items-center gap-1.5 text-[13px] text-ink/60 hover:text-red-700"><Trash2 className="size-4" aria-hidden />Remove</button>
              </div>
            </div>
            <p className="col-start-2 font-semibold text-navy-900 sm:col-start-3 sm:text-right">{formatINR(i.unitPricePaise * i.quantity)}</p>
          </li>
        ))}
      </ul>
      <aside className="h-fit border border-line bg-white p-7">
        <h2 className="text-lg font-semibold text-navy-900">Order summary</h2>
        <div className="mt-5"><OrderSummary /></div>
        <ButtonLink href="/checkout" className="mt-6 w-full">Proceed to checkout</ButtonLink>
        <ButtonLink href="/products" variant="ghost" className="mt-3 w-full" arrow={false}>Continue shopping</ButtonLink>
      </aside>
    </div>
  );
}
