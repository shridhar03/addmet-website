"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { useCart } from "./CartProvider";
import { Button, ButtonLink } from "@/components/ui/Button";
import { formatINR } from "@/lib/money";

type Variant = { id: string; name: string; price_paise: number | null; stock_status: string };

export function AddToCart({ product }: {
  product: {
    id: string; slug: string; name: string; image: string | null; price_paise: number | null; gst_rate: number;
    shipping_paise: number; purchase_mode: string; stock_status: string; variants: Variant[];
  };
}) {
  const { add } = useCart();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [variantId, setVariantId] = useState<string | null>(product.variants[0]?.id ?? null);
  const [added, setAdded] = useState(false);
  const variant = product.variants.find((v) => v.id === variantId) ?? null;
  const unit = variant?.price_paise ?? product.price_paise;
  const stock = variant?.stock_status ?? product.stock_status;
  const quoteHref = `/request-quote?interest=${encodeURIComponent(product.name)}`;

  if (product.purchase_mode !== "fixed_price" || !unit) {
    return (
      <div className="mt-8 border-t border-line pt-8">
        <p className="text-[15px] text-ink/70">
          {product.purchase_mode === "quote_only" ? "This product is supplied on quotation." : "This product is not available for direct online purchase."}
        </p>
        <ButtonLink href={quoteHref} className="mt-5">Request a Quote</ButtonLink>
      </div>
    );
  }

  const disabled = stock === "out_of_stock";
  const item = () => ({
    productId: product.id, variantId, slug: product.slug, name: product.name, variantName: variant?.name ?? null,
    image: product.image, unitPricePaise: unit, gstRate: product.gst_rate, shippingPaise: product.shipping_paise,
  });

  return (
    <div className="mt-8 border-t border-line pt-8">
      <p className="text-3xl font-semibold text-navy-900">{formatINR(unit)}</p>
      <p className="mt-1 text-[13px] text-ink/55">+ GST {product.gst_rate}%{product.shipping_paise ? ` · Shipping ${formatINR(product.shipping_paise)}` : ""}</p>

      {product.variants.length > 0 && (
        <fieldset className="mt-6">
          <legend className="label">Variant</legend>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((v) => (
              <label key={v.id} className={`cursor-pointer border px-4 py-2 text-[14px] transition-colors ${variantId === v.id ? "border-navy-900 bg-navy-900 text-white" : "border-line bg-white hover:border-steel-600"}`}>
                <input type="radio" name="variant" value={v.id} checked={variantId === v.id} onChange={() => setVariantId(v.id)} className="sr-only" />
                {v.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="flex items-center border border-line bg-white" role="group" aria-label="Quantity">
          <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid size-11 place-items-center hover:bg-mist"><Minus className="size-4" /></button>
          <input aria-label="Quantity" inputMode="numeric" value={qty} onChange={(e) => setQty(Math.max(1, Math.min(999, Number(e.target.value.replace(/\D/g, "")) || 1)))} className="h-11 w-14 border-x border-line text-center focus:outline-none" />
          <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(999, q + 1))} className="grid size-11 place-items-center hover:bg-mist"><Plus className="size-4" /></button>
        </div>
        <Button variant="dark" disabled={disabled} onClick={() => { add(item(), qty); setAdded(true); setTimeout(() => setAdded(false), 1800); }}>
          {added ? <><Check className="size-4" /> Added</> : "Add to Cart"}
        </Button>
        <Button disabled={disabled} onClick={() => { add(item(), qty); router.push("/checkout"); }}>Buy Now</Button>
      </div>
      {disabled && <p className="mt-3 text-[14px] text-red-700">Currently out of stock.</p>}
      <ButtonLink href={quoteHref} variant="ghost" className="mt-4">Need a bulk quantity? Request a quote</ButtonLink>
      <p aria-live="polite" className="sr-only">{added ? "Added to cart" : ""}</p>
    </div>
  );
}
