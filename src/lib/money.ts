/** All money is integer paise (₹1 = 100 paise) to avoid floating-point errors. */
export function formatINR(paise: number): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 }).format(
    paise / 100,
  );
}

export type PricedLine = { unitPricePaise: number; quantity: number; gstRate: number; shippingPaise: number };

/**
 * Totals for a set of lines. GST is computed per line on the line total and
 * rounded half-up to the paisa. Shipping: highest per-product shipping charge
 * in the cart (one consignment), not summed per unit.
 */
export function computeTotals(lines: PricedLine[]) {
  let subtotal = 0;
  let tax = 0;
  let shipping = 0;
  for (const l of lines) {
    if (!Number.isInteger(l.unitPricePaise) || l.unitPricePaise <= 0) throw new Error("Invalid unit price");
    if (!Number.isInteger(l.quantity) || l.quantity < 1 || l.quantity > 999) throw new Error("Invalid quantity");
    const lineTotal = l.unitPricePaise * l.quantity;
    subtotal += lineTotal;
    tax += Math.round((lineTotal * l.gstRate) / 100);
    shipping = Math.max(shipping, l.shippingPaise);
  }
  return { subtotal, tax, shipping, total: subtotal + tax + shipping };
}
