"use client";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, Mail, MessageCircle, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { company } from "@/content/company";
import Link from "next/link";
import { isStaticExport } from "@/lib/basePath";

type Errors = Partial<Record<string, string>>;

/**
 * Contact / Request-a-Quote form. Validated in the browser for fast feedback
 * and again on the server (the server is the source of truth).
 */
export function EnquiryForm({ type = "general", interests, defaultInterest = "", compact = false }: {
  type?: "general" | "quote" | "product"; interests: string[]; defaultInterest?: string; compact?: boolean;
}) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState("");
  const [fileName, setFileName] = useState("");
  const [fallback, setFallback] = useState<{ mail: string; wa: string } | null>(null);
  const startedAt = useRef(0);
  useEffect(() => { startedAt.current = Date.now(); }, []);

  function validate(fd: FormData): Errors {
    const e: Errors = {};
    const name = String(fd.get("fullName") || "").trim();
    const email = String(fd.get("email") || "").trim();
    const phone = String(fd.get("phone") || "").trim();
    const msg = String(fd.get("message") || "").trim();
    if (name.length < 2) e.fullName = "Please enter your name";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) e.email = "Enter a valid email address";
    if (phone && !/^[+0-9 ()-]{7,30}$/.test(phone)) e.phone = "Enter a valid phone number";
    if (msg.length < 10) e.message = "Please add a few more details (10+ characters)";
    const file = fd.get("attachment");
    if (file instanceof File && file.size > 0) {
      if (file.size > 10 * 1024 * 1024) e.attachment = "File must be 10 MB or smaller";
      else if (!["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(file.type)) e.attachment = "Upload a PDF, JPG, PNG or WebP";
    }
    return e;
  }

  async function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const fd = new FormData(form);
    const e = validate(fd);
    setErrors(e);
    if (Object.keys(e).length) {
      form.querySelector<HTMLElement>(`[name="${Object.keys(e)[0]}"]`)?.focus();
      return;
    }
    fd.set("enquiryType", type);
    fd.set("startedAt", String(startedAt.current));
    fd.set("sourcePage", window.location.pathname);
    setState("sending");
    try {
      // The static GitHub Pages build has no server, so it goes straight to the email / WhatsApp hand-off.
      const res = isStaticExport ? new Response(null, { status: 503 }) : await fetch("/api/enquiries", { method: "POST", body: fd });
      const json = await res.json().catch(() => ({}));
      if (res.status === 503) {
        // Online enquiries aren't connected yet: hand the same details to email or WhatsApp instead.
        const v = (k: string) => String(fd.get(k) || "").trim();
        const lines = [
          `Name: ${v("fullName")}`,
          ...(v("companyName") ? [`Company: ${v("companyName")}`] : []),
          `Email: ${v("email")}`,
          ...(v("phone") ? [`Phone: ${v("phone")}`] : []),
          ...(v("interest") ? [`Product / service: ${v("interest")}`] : []),
          ...(v("quantity") ? [`Quantity: ${v("quantity")}`] : []),
          "",
          v("message"),
        ];
        const body = lines.join("\n");
        const subject = `${type === "general" ? "Enquiry" : "Quotation request"}${v("interest") ? ` – ${v("interest")}` : ""}`;
        setFallback({
          mail: `mailto:${company.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
          wa: `https://wa.me/${company.phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`${subject}\n\n${body}`)}`,
        });
        setState("idle");
        return;
      }
      if (!res.ok) {
        if (json.fieldErrors) setErrors(json.fieldErrors);
        setMessage(json.error || "Something went wrong. Please try again or call us.");
        setState("error");
        return;
      }
      setReference(json.reference);
      setState("done");
      form.reset();
    } catch {
      setMessage("Network error. Please check your connection and try again.");
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div role="status" className="border border-line bg-white p-8 sm:p-10">
        <CheckCircle2 className="size-10 text-steel-600" aria-hidden />
        <h3 className="mt-5 text-2xl font-semibold text-navy-900">Thank you — we&apos;ve received your {type === "quote" ? "quote request" : "enquiry"}.</h3>
        <p className="mt-3 text-ink/70">Your reference is <strong className="font-mono text-navy-900">{reference}</strong>. Our team will get back to you shortly.</p>
        <Button variant="outline-dark" className="mt-6" onClick={() => setState("idle")}>Send another enquiry</Button>
      </div>
    );
  }

  if (fallback) {
    return (
      <div role="status" className="rounded-[6px] border border-line bg-white p-6 sm:p-10">
        <CheckCircle2 className="size-10 text-steel-600" aria-hidden />
        <h3 className="mt-5 text-2xl font-semibold text-navy-900">Your enquiry is ready to send.</h3>
        <p className="mt-3 text-ink/70">Choose how to send it. Your details are already filled in, so just press send in your email app or WhatsApp.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={fallback.mail} className="venom group relative isolate inline-flex min-h-11 items-center gap-2 overflow-hidden rounded-full bg-gold-400 px-6 py-3 text-[14px] font-semibold text-navy-900 [--venom:var(--color-navy-900)] [--venom-ink:#fff]">
            <span aria-hidden className="venom__goo"><span /><span /><span /><span /><span /></span>
            <span className="relative inline-flex items-center gap-2"><Mail aria-hidden className="size-4" /> Send by email</span>
          </a>
          <a href={fallback.wa} target="_blank" rel="noopener" className="venom group relative isolate inline-flex min-h-11 items-center gap-2 overflow-hidden rounded-full border border-ink/25 px-6 py-3 text-[14px] font-semibold text-ink [--venom:var(--color-navy-900)] [--venom-ink:#fff]">
            <span aria-hidden className="venom__goo"><span /><span /><span /><span /><span /></span>
            <span className="relative inline-flex items-center gap-2"><MessageCircle aria-hidden className="size-4" /> Send on WhatsApp</span>
          </a>
        </div>
        <p className="mt-5 text-[14px] text-ink/60">Or call us on <a href={company.phoneHref} className="font-semibold text-navy-900 underline">{company.phone}</a>.</p>
        <button type="button" onClick={() => setFallback(null)} className="mt-4 min-h-11 text-[14px] font-semibold text-steel-600 hover:text-navy-900">Edit my enquiry</button>
      </div>
    );
  }

  const err = (k: string) => errors[k] && <p id={`${k}-err`} className="mt-1.5 text-[13px] text-red-700">{errors[k]}</p>;
  const aria = (k: string) => ({ "aria-invalid": Boolean(errors[k]) || undefined, "aria-describedby": errors[k] ? `${k}-err` : undefined });

  return (
    <form onSubmit={onSubmit} noValidate className={`grid gap-5 ${compact ? "" : "rounded-[6px] border border-line bg-white p-5 sm:p-10"}`}>
      {/* Honeypot: hidden from people, bots fill it in */}
      <div aria-hidden className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label htmlFor="fullName" className="label">Full name *</label><input id="fullName" name="fullName" autoComplete="name" required className="field" {...aria("fullName")} />{err("fullName")}</div>
        <div><label htmlFor="companyName" className="label">Company name</label><input id="companyName" name="companyName" autoComplete="organization" className="field" /></div>
        <div><label htmlFor="email" className="label">Email *</label><input id="email" name="email" type="email" autoComplete="email" required className="field" {...aria("email")} />{err("email")}</div>
        <div><label htmlFor="phone" className="label">Phone</label><input id="phone" name="phone" type="tel" autoComplete="tel" className="field" {...aria("phone")} />{err("phone")}</div>
      </div>
      <div className={`grid gap-5 ${type !== "general" ? "sm:grid-cols-[2fr_1fr]" : ""}`}>
        <div>
          <label htmlFor="interest" className="label">Interested service / product</label>
          <select id="interest" name="interest" defaultValue={defaultInterest} className="field">
            <option value="">Select (optional)</option>
            {defaultInterest && !interests.includes(defaultInterest) && <option value={defaultInterest}>{defaultInterest}</option>}
            {interests.map((i) => <option key={i} value={i}>{i}</option>)}
            <option value="Not sure — need advice">Not sure — need advice</option>
          </select>
        </div>
        {type !== "general" && <div><label htmlFor="quantity" className="label">Quantity / batch size</label><input id="quantity" name="quantity" className="field" placeholder="e.g. 200 pcs" /></div>}
      </div>
      <div>
        <label htmlFor="message" className="label">{type !== "general" ? "Component details (material, size, required thickness, quantity) *" : "Message *"}</label>
        <textarea id="message" name="message" rows={5} required className="field resize-y" {...aria("message")} />{err("message")}
      </div>
      <div>
        <label htmlFor="attachment" className="label">Attachment (drawing or photo — PDF, JPG, PNG, WebP, max 10 MB)</label>
        <label htmlFor="attachment" className="flex cursor-pointer items-center gap-3 border border-dashed border-line bg-mist px-4 py-3 text-[14px] text-ink/70 hover:border-steel-600">
          <Paperclip className="size-4" aria-hidden /> {fileName || "Choose a file (optional)"}
        </label>
        <input id="attachment" name="attachment" type="file" accept=".pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")} {...aria("attachment")} />
        {err("attachment")}
      </div>
      {state === "error" && <p role="alert" className="border-l-2 border-red-700 bg-red-50 px-4 py-3 text-[14px] text-red-800">{message}</p>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-[13px] text-ink/55">By submitting you agree to our <Link href="/privacy-policy" className="underline">privacy policy</Link>.</p>
        <Button type="submit" disabled={state === "sending"}>
          {state === "sending" ? <><Loader2 className="size-4 animate-spin" /> Sending…</> : type === "quote" ? "Request Quote" : "Send Enquiry"}
        </Button>
      </div>
    </form>
  );
}
