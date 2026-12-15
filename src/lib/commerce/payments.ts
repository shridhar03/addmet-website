import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Marks an order paid exactly once. Safe to call from both the browser
 * verification route and the webhook (whichever arrives first wins; the
 * other becomes a no-op). Amount must equal the stored order total.
 */
export async function recordCapturedPayment(db: SupabaseClient, p: {
  razorpayOrderId: string; razorpayPaymentId: string; amountPaise: number; method?: string | null;
  verifiedSignature: boolean; raw?: unknown;
}): Promise<{ ok: true; orderId: string } | { ok: false; reason: string }> {
  const { data: order, error } = await db
    .from("orders").select("id,total_paise,status").eq("razorpay_order_id", p.razorpayOrderId).maybeSingle();
  if (error) throw error;
  if (!order) return { ok: false, reason: "order_not_found" };
  if (Number(order.total_paise) !== p.amountPaise) return { ok: false, reason: "amount_mismatch" };

  // Upsert the payment record keyed by the unique Razorpay payment id.
  const { error: payErr } = await db.from("payments").upsert(
    {
      order_id: order.id, razorpay_order_id: p.razorpayOrderId, razorpay_payment_id: p.razorpayPaymentId,
      amount_paise: p.amountPaise, status: "captured", verified_signature: p.verifiedSignature,
      method: p.method ?? null, raw_event: p.raw ?? null,
    },
    { onConflict: "razorpay_payment_id" },
  );
  if (payErr) throw payErr;

  // Conditional transition: only pending/failed orders move to paid.
  const { error: updErr } = await db
    .from("orders")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", order.id)
    .in("status", ["pending_payment", "payment_failed"]);
  if (updErr) throw updErr;
  return { ok: true, orderId: order.id };
}

export async function recordFailedPayment(db: SupabaseClient, p: {
  razorpayOrderId: string; razorpayPaymentId: string; amountPaise: number; errorCode?: string | null;
  errorDescription?: string | null; raw?: unknown;
}) {
  const { data: order } = await db.from("orders").select("id").eq("razorpay_order_id", p.razorpayOrderId).maybeSingle();
  if (!order) return;
  await db.from("payments").upsert(
    {
      order_id: order.id, razorpay_order_id: p.razorpayOrderId, razorpay_payment_id: p.razorpayPaymentId,
      amount_paise: p.amountPaise, status: "failed", error_code: p.errorCode ?? null,
      error_description: p.errorDescription ?? null, raw_event: p.raw ?? null,
    },
    { onConflict: "razorpay_payment_id", ignoreDuplicates: false },
  );
  // Never downgrade a paid order.
  await db.from("orders").update({ status: "payment_failed" }).eq("id", order.id).eq("status", "pending_payment");
}
