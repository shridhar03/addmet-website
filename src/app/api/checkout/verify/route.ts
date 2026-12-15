import { NextResponse } from "next/server";
import { verifyPaymentSchema } from "@/lib/validation";
import { createServiceClient } from "@/lib/supabase/service";
import { paymentsEnabled } from "@/lib/env";
import { fetchRazorpayPayment, verifyPaymentSignature } from "@/lib/razorpay";
import { recordCapturedPayment } from "@/lib/commerce/payments";

export const runtime = "nodejs";

/**
 * Called by the browser after Razorpay Checkout succeeds. We do NOT trust
 * that report: we verify the HMAC signature AND fetch the payment from
 * Razorpay to confirm status, order id and amount before marking paid.
 */
export async function POST(req: Request) {
  if (!paymentsEnabled()) return NextResponse.json({ error: "Payments disabled" }, { status: 503 });
  const parsed = verifyPaymentSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid payment response" }, { status: 400 });
  const d = parsed.data;
  const keyId = process.env.RAZORPAY_KEY_ID!, secret = process.env.RAZORPAY_KEY_SECRET!;

  if (!verifyPaymentSignature({ orderId: d.razorpay_order_id, paymentId: d.razorpay_payment_id, signature: d.razorpay_signature, secret })) {
    return NextResponse.json({ error: "Payment signature verification failed" }, { status: 400 });
  }
  const db = createServiceClient();
  const { data: order } = await db.from("orders").select("id,razorpay_order_id").eq("id", d.orderId).maybeSingle();
  if (!order || order.razorpay_order_id !== d.razorpay_order_id) return NextResponse.json({ error: "Order mismatch" }, { status: 400 });

  const payment = await fetchRazorpayPayment(d.razorpay_payment_id, keyId, secret);
  if (payment.order_id !== d.razorpay_order_id || payment.currency !== "INR") return NextResponse.json({ error: "Payment mismatch" }, { status: 400 });
  if (payment.status !== "captured" && payment.status !== "authorized") {
    return NextResponse.json({ error: "Payment not completed", status: payment.status }, { status: 402 });
  }
  // "authorized" requires auto-capture to be ON in the Razorpay dashboard; the webhook confirms capture.
  const result = await recordCapturedPayment(db, {
    razorpayOrderId: d.razorpay_order_id, razorpayPaymentId: payment.id, amountPaise: payment.amount,
    method: payment.method, verifiedSignature: true,
  });
  if (!result.ok) return NextResponse.json({ error: "Payment could not be matched to the order", reason: result.reason }, { status: 400 });
  return NextResponse.json({ ok: true, orderId: result.orderId });
}
