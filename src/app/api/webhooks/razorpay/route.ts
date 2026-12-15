import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { recordCapturedPayment, recordFailedPayment } from "@/lib/commerce/payments";

export const runtime = "nodejs";

type PaymentEntity = { id: string; order_id: string; amount: number; currency: string; status: string; method?: string; error_code?: string; error_description?: string };

export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });

  const raw = await req.text(); // raw body is required for signature verification
  const signature = req.headers.get("x-razorpay-signature") || "";
  if (!verifyWebhookSignature(raw, signature, secret)) return NextResponse.json({ error: "Invalid signature" }, { status: 400 });

  const event = JSON.parse(raw) as { event: string; payload: { payment?: { entity: PaymentEntity } } };
  const eventId = req.headers.get("x-razorpay-event-id");
  const db = createServiceClient();

  // Idempotency: Razorpay retries webhooks; process each event id once.
  if (eventId) {
    const { error } = await db.from("webhook_events").insert({ id: eventId, provider: "razorpay", event: event.event });
    if (error?.code === "23505") return NextResponse.json({ ok: true, duplicate: true });
    if (error) throw error;
  }

  const p = event.payload.payment?.entity;
  try {
    if (p && (event.event === "payment.captured" || event.event === "order.paid")) {
      const r = await recordCapturedPayment(db, { razorpayOrderId: p.order_id, razorpayPaymentId: p.id, amountPaise: p.amount, method: p.method, verifiedSignature: true, raw: event });
      if (!r.ok) console.error("webhook capture not applied", r.reason, p.order_id);
    } else if (p && event.event === "payment.failed") {
      await recordFailedPayment(db, { razorpayOrderId: p.order_id, razorpayPaymentId: p.id, amountPaise: p.amount, errorCode: p.error_code, errorDescription: p.error_description, raw: event });
    }
  } catch (e) {
    // Let Razorpay retry: remove the idempotency marker so the retry is processed.
    if (eventId) await db.from("webhook_events").delete().eq("id", eventId);
    throw e;
  }
  return NextResponse.json({ ok: true });
}
