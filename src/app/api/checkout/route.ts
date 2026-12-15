import { NextResponse } from "next/server";
import { checkoutSchema } from "@/lib/validation";
import { createServiceClient } from "@/lib/supabase/service";
import { paymentsEnabled } from "@/lib/env";
import { CartError, priceCart } from "@/lib/commerce/pricing";
import { createRazorpayOrder } from "@/lib/razorpay";

export const runtime = "nodejs";

type Addr = { fullName: string; line1: string; line2?: string; city: string; state: string; postalCode: string; phone: string };
const toAddr = (a: Addr) => ({ full_name: a.fullName, line1: a.line1, line2: a.line2 || null, city: a.city, state: a.state, postal_code: a.postalCode, country: "IN", phone: a.phone });

export async function POST(req: Request) {
  if (!paymentsEnabled()) {
    return NextResponse.json({ error: "Online payment is not enabled yet. Please request a quotation instead.", code: "payments_disabled" }, { status: 503 });
  }
  const body = await req.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check your details.", issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, { status: 422 });
  }
  const d = parsed.data;
  const shipping = d.shippingSameAsBilling ? d.billing : d.shipping;
  if (!shipping) return NextResponse.json({ error: "Shipping address is required." }, { status: 422 });

  const db = createServiceClient();
  const keyId = process.env.RAZORPAY_KEY_ID!;

  // Idempotency: a repeated submit returns the same order instead of creating a duplicate.
  const { data: existing } = await db.from("orders").select("id,order_number,total_paise,status,razorpay_order_id").eq("idempotency_key", d.idempotencyKey).maybeSingle();
  if (existing) {
    if (existing.status === "paid") return NextResponse.json({ error: "This order has already been paid.", orderId: existing.id, code: "already_paid" }, { status: 409 });
    return NextResponse.json({ orderId: existing.id, orderNumber: existing.order_number, razorpayOrderId: existing.razorpay_order_id, amount: existing.total_paise, keyId });
  }

  // Abuse guard: cap unpaid orders per email.
  const since = new Date(Date.now() - 30 * 60_000).toISOString();
  const { count } = await db.from("orders").select("id", { count: "exact", head: true }).eq("email", d.customer.email).eq("status", "pending_payment").gte("created_at", since);
  if ((count ?? 0) >= 5) return NextResponse.json({ error: "Too many pending orders. Please complete or wait before trying again." }, { status: 429 });

  let priced;
  try { priced = await priceCart(db, d.items); }
  catch (e) {
    if (e instanceof CartError) return NextResponse.json({ error: e.message, code: "cart_invalid" }, { status: 409 });
    throw e;
  }
  const t = priced.totals;

  const { data: customer, error: custErr } = await db.from("customers").upsert(
    { email: d.customer.email, full_name: d.customer.fullName, phone: d.customer.phone, company_name: d.customer.companyName || null, gstin: d.customer.gstin || null },
    { onConflict: "email" },
  ).select("id").single();
  if (custErr) throw custErr;

  await db.from("addresses").insert([
    { customer_id: customer.id, kind: "billing", ...toAddr(d.billing) },
    { customer_id: customer.id, kind: "shipping", ...toAddr(shipping) },
  ]);

  const { data: order, error: orderErr } = await db.from("orders").insert({
    customer_id: customer.id, email: d.customer.email, status: "pending_payment",
    subtotal_paise: t.subtotal, tax_paise: t.tax, shipping_paise: t.shipping, total_paise: t.total,
    billing_address: { ...toAddr(d.billing), company: d.customer.companyName || null, gstin: d.customer.gstin || null },
    shipping_address: toAddr(shipping), notes: d.notes || null, idempotency_key: d.idempotencyKey,
  }).select("id,order_number").single();
  if (orderErr) {
    if (orderErr.code === "23505") return NextResponse.json({ error: "Duplicate submission — please refresh.", code: "duplicate" }, { status: 409 });
    throw orderErr;
  }

  const { error: itemsErr } = await db.from("order_items").insert(priced.items.map((i) => ({
    order_id: order.id, product_id: i.productId, product_name: i.productName, variant_id: i.variantId, variant_name: i.variantName,
    sku: i.sku, unit_price_paise: i.unitPricePaise, gst_rate: i.gstRate, quantity: i.quantity, line_total_paise: i.unitPricePaise * i.quantity,
  })));
  if (itemsErr) { await db.from("orders").delete().eq("id", order.id); throw itemsErr; }

  try {
    const rzp = await createRazorpayOrder({
      amountPaise: t.total, receipt: order.order_number, notes: { order_id: order.id },
      keyId, keySecret: process.env.RAZORPAY_KEY_SECRET!,
    });
    await db.from("orders").update({ razorpay_order_id: rzp.id }).eq("id", order.id);
    await db.from("payments").insert({ order_id: order.id, razorpay_order_id: rzp.id, amount_paise: t.total, status: "created" });
    return NextResponse.json({ orderId: order.id, orderNumber: order.order_number, razorpayOrderId: rzp.id, amount: t.total, keyId });
  } catch (e) {
    console.error("razorpay order creation failed", e);
    await db.from("orders").update({ status: "cancelled", notes: "Payment gateway order creation failed" }).eq("id", order.id);
    return NextResponse.json({ error: "Payment gateway is unavailable. Please try again shortly." }, { status: 502 });
  }
}
