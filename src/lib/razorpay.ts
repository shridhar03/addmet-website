import { createHmac, timingSafeEqual } from "node:crypto";

function safeEqualHex(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Checkout signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret). */
export function verifyPaymentSignature(p: { orderId: string; paymentId: string; signature: string; secret: string }) {
  const expected = createHmac("sha256", p.secret).update(`${p.orderId}|${p.paymentId}`).digest("hex");
  return safeEqualHex(expected, p.signature);
}

/** Webhook signature: HMAC_SHA256(raw_body, webhook_secret). Must use the RAW body. */
export function verifyWebhookSignature(rawBody: string, signature: string, secret: string) {
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqualHex(expected, signature);
}

export type RazorpayOrder = { id: string; amount: number; currency: string; receipt: string; status: string };

export async function createRazorpayOrder(input: {
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
  keyId: string;
  keySecret: string;
}): Promise<RazorpayOrder> {
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Basic " + Buffer.from(`${input.keyId}:${input.keySecret}`).toString("base64"),
    },
    body: JSON.stringify({ amount: input.amountPaise, currency: "INR", receipt: input.receipt, notes: input.notes }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Razorpay order creation failed (${res.status})`);
  return (await res.json()) as RazorpayOrder;
}

/** Server-side lookup of a payment — used to confirm amount/status, never trusting the browser. */
export async function fetchRazorpayPayment(paymentId: string, keyId: string, keySecret: string) {
  const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64") },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Razorpay payment fetch failed (${res.status})`);
  return (await res.json()) as {
    id: string; order_id: string; amount: number; currency: string; status: string; method?: string;
    error_code?: string | null; error_description?: string | null;
  };
}
