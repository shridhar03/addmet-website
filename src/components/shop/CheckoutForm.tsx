"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Loader2, Lock, ShieldCheck } from "lucide-react";
import { useCart } from "./CartProvider";
import { OrderSummary } from "./CartView";
import { Button, ButtonLink } from "@/components/ui/Button";

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Razorpay?: any;
  }
}

const STATES = ["Andaman and Nicobar Islands","Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chandigarh","Chhattisgarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Goa","Gujarat","Haryana","Himachal Pradesh","Jammu and Kashmir","Jharkhand","Karnataka","Kerala","Ladakh","Lakshadweep","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Puducherry","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal"];

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

function AddressFields({ prefix, legend }: { prefix: string; legend: string }) {
  const id = (n: string) => `${prefix}-${n}`;
  return (
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="mb-2 text-lg font-semibold text-navy-900">{legend}</legend>
      <div className="sm:col-span-2"><label className="label" htmlFor={id("fullName")}>Full name *</label><input required id={id("fullName")} name={id("fullName")} autoComplete={`${prefix} name`} className="field" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor={id("line1")}>Address line 1 *</label><input required minLength={3} id={id("line1")} name={id("line1")} autoComplete={`${prefix} address-line1`} className="field" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor={id("line2")}>Address line 2</label><input id={id("line2")} name={id("line2")} autoComplete={`${prefix} address-line2`} className="field" /></div>
      <div><label className="label" htmlFor={id("city")}>City *</label><input required id={id("city")} name={id("city")} autoComplete={`${prefix} address-level2`} className="field" /></div>
      <div><label className="label" htmlFor={id("state")}>State *</label><select required id={id("state")} name={id("state")} defaultValue="Maharashtra" className="field">{STATES.map((s) => <option key={s}>{s}</option>)}</select></div>
      <div><label className="label" htmlFor={id("postalCode")}>PIN code *</label><input required pattern="[1-9][0-9]{5}" inputMode="numeric" maxLength={6} id={id("postalCode")} name={id("postalCode")} autoComplete={`${prefix} postal-code`} className="field" /></div>
      <div><label className="label" htmlFor={id("phone")}>Phone *</label><input required type="tel" pattern="[+0-9 ()\-]{7,30}" id={id("phone")} name={id("phone")} autoComplete={`${prefix} tel`} className="field" /></div>
    </fieldset>
  );
}

const addr = (fd: FormData, p: string) => ({
  fullName: String(fd.get(`${p}-fullName`) || ""), line1: String(fd.get(`${p}-line1`) || ""), line2: String(fd.get(`${p}-line2`) || ""),
  city: String(fd.get(`${p}-city`) || ""), state: String(fd.get(`${p}-state`) || ""), postalCode: String(fd.get(`${p}-postalCode`) || ""), phone: String(fd.get(`${p}-phone`) || ""),
});

export function CheckoutForm({ paymentsEnabled }: { paymentsEnabled: boolean }) {
  const { items, ready, clear } = useCart();
  const router = useRouter();
  const [sameAddr, setSameAddr] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [quoteSent, setQuoteSent] = useState("");
  const idemKey = useRef<string>("");
  const startedAt = useRef(0);
  useEffect(() => { idemKey.current = crypto.randomUUID(); startedAt.current = Date.now(); }, []);

  if (!ready) return <p className="text-ink/60">Loading…</p>;
  if (!items.length && !quoteSent) {
    return <div className="border border-line bg-white p-10 text-center"><p className="text-ink/70">Your cart is empty.</p><ButtonLink href="/products" className="mt-6">Browse products</ButtonLink></div>;
  }

  async function sendAsQuote(form: HTMLFormElement) {
    const fd = new FormData(form);
    const body = new FormData();
    body.set("fullName", String(fd.get("fullName") || ""));
    body.set("email", String(fd.get("email") || ""));
    body.set("phone", String(fd.get("phone") || ""));
    body.set("companyName", String(fd.get("companyName") || ""));
    body.set("enquiryType", "product");
    body.set("interest", "Online cart");
    body.set("startedAt", String(startedAt.current));
    body.set("sourcePage", "/checkout");
    body.set("consent", fd.get("consent") === "yes" ? "yes" : "");
    body.set("message", "Quotation requested for cart:\n" + items.map((i) => `- ${i.name}${i.variantName ? ` (${i.variantName})` : ""} × ${i.quantity}`).join("\n") + (fd.get("notes") ? `\n\nNotes: ${fd.get("notes")}` : ""));
    const res = await fetch("/api/enquiries", { method: "POST", body });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || "Could not send your request.");
    setQuoteSent(json.reference);
    clear();
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.reportValidity()) return;
    setError("");
    setBusy(true);
    try {
      if (!paymentsEnabled) { await sendAsQuote(form); return; }
      const fd = new FormData(form);
      const payload = {
        idempotencyKey: idemKey.current,
        customer: { fullName: String(fd.get("fullName")), email: String(fd.get("email")), phone: String(fd.get("phone")), companyName: String(fd.get("companyName") || ""), gstin: String(fd.get("gstin") || "") },
        billing: addr(fd, "billing"), shippingSameAsBilling: sameAddr, shipping: sameAddr ? undefined : addr(fd, "shipping"),
        notes: String(fd.get("notes") || ""),
        items: items.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
      };
      const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const order = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (order.code === "already_paid") { clear(); router.push(`/order-confirmation/${order.orderId}`); return; }
        throw new Error(order.issues?.[0] ? `${order.issues[0].path}: ${order.issues[0].message}` : order.error || "Checkout failed.");
      }
      if (!(await loadRazorpay())) throw new Error("Could not load the payment window. Check your connection and try again.");

      await new Promise<void>((resolve, reject) => {
        const rzp = new window.Razorpay({
          key: order.keyId, order_id: order.razorpayOrderId, amount: order.amount, currency: "INR",
          name: "ADD MET Surface Technology", description: `Order ${order.orderNumber}`,
          image: "/brand/addmet-logo.svg",
          prefill: { name: payload.customer.fullName, email: payload.customer.email, contact: payload.customer.phone },
          theme: { color: "#071426" },
          handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
            const v = await fetch("/api/checkout/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: order.orderId, ...r }) });
            if (v.ok) { clear(); router.push(`/order-confirmation/${order.orderId}`); resolve(); }
            else reject(new Error("We could not verify your payment yet. If money was debited, it will be confirmed automatically — please check your order history or contact us."));
          },
          modal: { ondismiss: () => reject(new Error("Payment was cancelled. You can try again — you won't be charged twice.")) },
        });
        rzp.on("payment.failed", (r: { error?: { description?: string } }) => reject(new Error(r.error?.description || "Payment failed. Please try again.")));
        rzp.open();
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (quoteSent) {
    return (
      <div role="status" className="border border-line bg-white p-10">
        <h2 className="text-2xl font-semibold text-navy-900">Quotation request received</h2>
        <p className="mt-3 text-ink/70">Reference <strong className="font-mono">{quoteSent}</strong>. Our team will contact you with pricing and availability.</p>
        <ButtonLink href="/" className="mt-6">Back to home</ButtonLink>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
      <div className="grid gap-10 border border-line bg-white p-6 sm:p-10">
        {!paymentsEnabled && (
          <p role="note" className="border-l-2 border-gold-500 bg-gold-400/10 px-5 py-4 text-[14px] text-ink/80">
            <strong>Online payment is not enabled yet.</strong> Submit your details and we&apos;ll send a quotation for the items in your cart.
          </p>
        )}
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 text-lg font-semibold text-navy-900">Customer information</legend>
          <div><label className="label" htmlFor="fullName">Full name *</label><input required minLength={2} id="fullName" name="fullName" autoComplete="name" className="field" /></div>
          <div><label className="label" htmlFor="email">Email *</label><input required type="email" id="email" name="email" autoComplete="email" className="field" /></div>
          <div><label className="label" htmlFor="phone">Phone *</label><input required type="tel" pattern="[+0-9 ()\-]{7,30}" id="phone" name="phone" autoComplete="tel" className="field" /></div>
          <div><label className="label" htmlFor="companyName">Company</label><input id="companyName" name="companyName" autoComplete="organization" className="field" /></div>
          {paymentsEnabled && <div className="sm:col-span-2"><label className="label" htmlFor="gstin">GSTIN (for a GST invoice)</label><input id="gstin" name="gstin" pattern="[0-9A-Za-z]{15}" maxLength={15} className="field uppercase" /></div>}
        </fieldset>
        {paymentsEnabled && (
          <>
            <AddressFields prefix="billing" legend="Billing address" />
            <label className="flex items-center gap-3 text-[15px]"><input type="checkbox" checked={sameAddr} onChange={(e) => setSameAddr(e.target.checked)} className="size-4 accent-navy-900" />Ship to the billing address</label>
            {!sameAddr && <AddressFields prefix="shipping" legend="Shipping address" />}
          </>
        )}
        <div><label className="label" htmlFor="notes">Order notes</label><textarea id="notes" name="notes" rows={3} maxLength={1000} className="field" /></div>
        <label className="flex items-start gap-3 text-[13px] leading-relaxed text-ink/70">
          <input type="checkbox" name="consent" value="yes" required className="mt-0.5 size-4 shrink-0 accent-navy-900" />
          <span>I agree that ADD MET may use the details above to process this request and contact me about it, as described in the <a href="/privacy-policy" className="underline">privacy policy</a>. I can withdraw this consent at any time.</span>
        </label>
      </div>

      <aside className="h-fit border border-line bg-white p-7 lg:sticky lg:top-28">
        <h2 className="text-lg font-semibold text-navy-900">Order review</h2>
        <ul className="mt-5 grid gap-2 border-b border-line pb-5 text-[14px]">
          {items.map((i) => <li key={i.productId + (i.variantId ?? "")} className="flex justify-between gap-3"><span>{i.name}{i.variantName ? ` · ${i.variantName}` : ""} × {i.quantity}</span></li>)}
        </ul>
        <div className="mt-5"><OrderSummary compact /></div>
        {error && <p role="alert" className="mt-5 border-l-2 border-red-700 bg-red-50 px-4 py-3 text-[14px] text-red-800">{error}</p>}
        <Button type="submit" disabled={busy} className="mt-6 w-full">
          {busy ? <><Loader2 className="size-4 animate-spin" />Processing…</> : paymentsEnabled ? <><Lock className="size-4" />Pay securely</> : "Request quotation"}
        </Button>
        {paymentsEnabled && <p className="mt-4 flex items-center gap-2 text-[12px] text-ink/55"><ShieldCheck className="size-4" aria-hidden />Payments processed by Razorpay. Card and UPI details never reach our servers.</p>}
      </aside>
    </form>
  );
}
