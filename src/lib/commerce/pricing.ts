import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { computeTotals } from "@/lib/money";

export type RequestedItem = { productId: string; variantId?: string | null; quantity: number };
export type PricedItem = {
  productId: string; variantId: string | null; productName: string; variantName: string | null; sku: string | null;
  unitPricePaise: number; gstRate: number; shippingPaise: number; quantity: number;
};

export class CartError extends Error {}

/**
 * Re-prices the cart from the database. The browser's prices are ignored.
 * Only published, fixed-price, in-stock/made-to-order products may be purchased.
 */
export async function priceCart(db: SupabaseClient, items: RequestedItem[]) {
  const ids = [...new Set(items.map((i) => i.productId))];
  const { data: products, error } = await db
    .from("products")
    .select("id,name,sku,status,purchase_mode,price_paise,gst_rate,shipping_paise,stock_status,product_variants(id,name,sku,price_paise,stock_status)")
    .in("id", ids);
  if (error) throw error;

  const priced: PricedItem[] = items.map((req) => {
    const p = products?.find((x) => x.id === req.productId);
    if (!p || p.status !== "published") throw new CartError("A product in your cart is no longer available.");
    if (p.purchase_mode !== "fixed_price") throw new CartError(`${p.name} is available on quotation only.`);
    const variants = (p.product_variants ?? []) as { id: string; name: string; sku: string | null; price_paise: number | null; stock_status: string }[];
    const v = req.variantId ? variants.find((x) => x.id === req.variantId) : null;
    if (req.variantId && !v) throw new CartError(`The selected option for ${p.name} is no longer available.`);
    if (!req.variantId && variants.length) throw new CartError(`Please choose an option for ${p.name}.`);
    const stock = v?.stock_status ?? p.stock_status;
    if (stock === "out_of_stock") throw new CartError(`${p.name} is out of stock.`);
    const unit = Number(v?.price_paise ?? p.price_paise);
    if (!unit || unit <= 0) throw new CartError(`${p.name} has no price set.`);
    return {
      productId: p.id, variantId: v?.id ?? null, productName: p.name, variantName: v?.name ?? null,
      sku: v?.sku ?? p.sku, unitPricePaise: unit, gstRate: Number(p.gst_rate), shippingPaise: Number(p.shipping_paise),
      quantity: req.quantity,
    };
  });
  return { items: priced, totals: computeTotals(priced) };
}
