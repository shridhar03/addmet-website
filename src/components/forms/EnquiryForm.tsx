"use client";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, Mail, MessageCircle, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { company } from "@/content/company";
import Link from "next/link";
import { isStaticExport } from "@/lib/basePath";
import { buildEnquiryText, MATERIALS, PURPOSES } from "@/lib/enquiryMessage";
import { CONSENT_VERSION, consentNotice, NOTICE_LANGS, type NoticeLang } from "@/content/consent";
import { checkEmail, checkMobile } from "@/lib/contact";
import { WhatsAppPreview } from "./WhatsAppPreview";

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
  const [fallback, setFallback] = useState<{ mail: string; wa: string; text: string } | null>(null);
  const [waAfter, setWaAfter] = useState("");
  const [lang, setLang] = useState<NoticeLang>("en");
  const notice = consentNotice[lang];
  const consentBox = useRef<HTMLInputElement>(null);
  const startedAt = useRef(0);
  useEffect(() => { startedAt.current = Date.now(); }, []);

  /** Agreement covers the wording that was on screen, so switching language asks for it again. */
  function changeLang(l: NoticeLang) {
    if (l === lang) return;
    setLang(l);
    if (consentBox.current) consentBox.current.checked = false;
    setErrors((prev) => ({ ...prev, consent: undefined }));
  }

  function validate(fd: FormData): Errors {
    const e: Errors = {};
    const name = String(fd.get("fullName") || "").trim();
    const email = String(fd.get("email") || "").trim();
    const phone = String(fd.get("phone") || "").trim();
    const msg = String(fd.get("message") || "").trim();
    if (name.length < 2) e.fullName = "Please enter your name";
    const em = checkEmail(email);
    if (!em.ok) e.email = em.error;
    const mob = checkMobile(phone);
    if (!mob.ok) e.phone = mob.error;
    if (msg.length < 10) e.message = "Please add a few more details (10+ characters)";
    if (fd.get("consent") !== "yes") e.consent = notice.error;
    const file = fd.get("attachment");
    if (file instanceof File && file.size > 0) {
      if (file.size > 10 * 1024 * 1024) e.attachment = "File must be 10 MB or smaller";
      else if (!["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(file.type)) e.attachment = "Upload a PDF, JPG, PNG or WebP";
    }
    return e;
  }

  /** Check email / mobile as soon as the person leaves the field, and tidy the value. */
  function onBlurCheck(ev: React.FocusEvent<HTMLInputElement>) {
    const el = ev.currentTarget;
    if (!el.value.trim()) return; // don't nag before they've typed anything
    const r = el.name === "email" ? checkEmail(el.value) : checkMobile(el.value);
    if (r.ok) el.value = r.value;
    setErrors((prev) => ({ ...prev, [el.name]: r.ok ? undefined : r.error }));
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
    // Send the tidied versions, e.g. "+91 98765 43210".
    const em = checkEmail(String(fd.get("email") || "")); if (em.ok) fd.set("email", em.value);
    const mob = checkMobile(String(fd.get("phone") || "")); if (mob.ok) fd.set("phone", mob.value);
    fd.set("enquiryType", type);
    fd.set("startedAt", String(startedAt.current));
    fd.set("sourcePage", window.location.pathname);
    fd.set("consentVersion", `${CONSENT_VERSION}-${lang}`);
    const file = fd.get("attachment");
    const get = (k: string) => (k === "hasAttachment" ? (file instanceof File && file.size > 0 ? "1" : "") : String(fd.get(k) || "").trim());

    // Static site (GitHub Pages): nothing to save to, so show the WhatsApp message for a final check, then send it there.
    if (isStaticExport) {
      const t = buildEnquiryText(get, type);
      setFallback({ mail: t.mail, wa: t.whatsapp, text: t.body });
      window.scrollTo({ top: Math.max(0, form.getBoundingClientRect().top + window.scrollY - 100), behavior: "smooth" });
      return;
    }

    setState("sending");
    try {
      const res = await fetch("/api/enquiries", { method: "POST", body: fd });
      const json = await res.json().catch(() => ({}));
      if (res.status === 503) {
        // Online enquiries aren't connected yet: hand the same details to WhatsApp or email instead.
        const t = buildEnquiryText(get, type);
        setFallback({ mail: t.mail, wa: t.whatsapp, text: t.body });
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
      // Saved: also offer the same requirement on WhatsApp, quoting the reference.
      setWaAfter(buildEnquiryText(get, type, json.reference).whatsapp);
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
        <div className="mt-6 flex flex-wrap gap-3">
          {waAfter && (
            <a href={waAfter} target="_blank" rel="noopener" className="venom group relative isolate inline-flex min-h-11 items-center gap-2 overflow-hidden rounded-full bg-gold-400 px-6 py-3 text-[14px] font-semibold text-navy-900 [--venom:var(--color-navy-900)] [--venom-ink:#fff]">
              <span aria-hidden className="venom__goo"><span /><span /><span /><span /><span /></span>
              <span className="relative inline-flex items-center gap-2"><MessageCircle aria-hidden className="size-4" /> Also send on WhatsApp</span>
            </a>
          )}
          <Button variant="outline-dark" onClick={() => setState("idle")}>Send another enquiry</Button>
        </div>
      </div>
    );
  }

  // The form stays mounted (only hidden) under the preview, so "Edit my enquiry" brings back everything they typed.
  const fallbackPanel = fallback && (
      <div role="status" className="rounded-[6px] border border-line bg-white p-6 sm:p-10">
        <CheckCircle2 className="size-10 text-steel-600" aria-hidden />
        <h3 className="mt-5 text-2xl font-semibold text-navy-900">Your enquiry is ready to send on WhatsApp.</h3>
        <p className="mt-3 text-ink/85">Check the message below. Press <strong>Send on WhatsApp</strong> and it opens already typed, ready for you to send.</p>
        <div className="mt-6 max-w-xl"><WhatsAppPreview text={fallback.text} /></div>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={fallback.wa} target="_blank" rel="noopener" className="venom group relative isolate inline-flex min-h-11 items-center gap-2 overflow-hidden rounded-full bg-gold-400 px-6 py-3 text-[14px] font-semibold text-navy-900 [--venom:var(--color-navy-900)] [--venom-ink:#fff]">
            <span aria-hidden className="venom__goo"><span /><span /><span /><span /><span /></span>
            <span className="relative inline-flex items-center gap-2"><MessageCircle aria-hidden className="size-4" /> Send on WhatsApp</span>
          </a>
          <a href={fallback.mail} className="venom group relative isolate inline-flex min-h-11 items-center gap-2 overflow-hidden rounded-full border border-ink/25 px-6 py-3 text-[14px] font-semibold text-ink [--venom:var(--color-navy-900)] [--venom-ink:#fff]">
            <span aria-hidden className="venom__goo"><span /><span /><span /><span /><span /></span>
            <span className="relative inline-flex items-center gap-2"><Mail aria-hidden className="size-4" /> Send by email instead</span>
          </a>
        </div>
        <p className="mt-5 text-[14px] text-ink/80">Or call us on <a href={company.phoneHref} className="font-semibold text-navy-900 underline">{company.phone}</a>.</p>
        <button type="button" onClick={() => setFallback(null)} className="mt-4 min-h-11 text-[14px] font-semibold text-steel-600 hover:text-navy-900">Edit my enquiry</button>
      </div>
  );

  const err = (k: string) => errors[k] && <p id={`${k}-err`} className="mt-1.5 text-[13px] font-medium text-red-700">{errors[k]}</p>;
  const aria = (k: string) => ({ "aria-invalid": Boolean(errors[k]) || undefined, "aria-describedby": errors[k] ? `${k}-err` : undefined });

  return (
    <>
    {fallbackPanel}
    <form onSubmit={onSubmit} noValidate hidden={Boolean(fallback)} className={`grid gap-5 ${compact ? "" : "rounded-[6px] border border-line bg-white p-5 sm:p-10"}`}>
      {/* Honeypot: hidden from people, bots fill it in */}
      <div aria-hidden className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label htmlFor="fullName" className="label">Full name *</label><input id="fullName" name="fullName" autoComplete="name" required className="field" {...aria("fullName")} />{err("fullName")}</div>
        <div><label htmlFor="companyName" className="label">Company name</label><input id="companyName" name="companyName" autoComplete="organization" className="field" /></div>
        <div><label htmlFor="email" className="label">Email *</label><input id="email" name="email" type="email" inputMode="email" autoComplete="email" maxLength={200} required placeholder="name@company.com" onBlur={onBlurCheck} className="field" {...aria("email")} />{err("email")}</div>
        <div><label htmlFor="phone" className="label">Mobile number *</label><input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} required placeholder="+91 98765 43210" onBlur={onBlurCheck} className="field" {...aria("phone")} />{err("phone")}</div>
      </div>
      <div>
        <label htmlFor="interest" className="label">Interested service / product</label>
        <select id="interest" name="interest" defaultValue={defaultInterest} className="field">
          <option value="">Select (optional)</option>
          {defaultInterest && !interests.includes(defaultInterest) && <option value={defaultInterest}>{defaultInterest}</option>}
          {interests.map((i) => <option key={i} value={i}>{i}</option>)}
          <option value="Not sure — need advice">Not sure — need advice</option>
        </select>
      </div>
      {type !== "general" && (
        <fieldset className="grid gap-5 rounded-[6px] border border-line p-4 sm:grid-cols-2 sm:p-5">
          <legend className="px-1 text-[13px] font-semibold uppercase tracking-[0.12em] text-navy-900">Your requirement</legend>
          <div>
            <label htmlFor="material" className="label">Base material</label>
            <select id="material" name="material" defaultValue="" className="field">
              <option value="">Select (optional)</option>
              {MATERIALS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="purpose" className="label">Main requirement</label>
            <select id="purpose" name="purpose" defaultValue="" className="field">
              <option value="">Select (optional)</option>
              {PURPOSES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div><label htmlFor="partSize" className="label">Part size / dimensions</label><input id="partSize" name="partSize" maxLength={120} className="field" placeholder="e.g. 250 × 120 × 60 mm" /></div>
          <div><label htmlFor="thickness" className="label">Required coating thickness</label><input id="thickness" name="thickness" maxLength={80} className="field" placeholder="e.g. 20 µm, or not sure" /></div>
          <div><label htmlFor="quantity" className="label">Quantity / batch size</label><input id="quantity" name="quantity" maxLength={120} className="field" placeholder="e.g. 200 pcs" /></div>
          <div><label htmlFor="neededBy" className="label">Needed by</label><input id="neededBy" name="neededBy" type="date" className="field" /></div>
        </fieldset>
      )}
      <div>
        <label htmlFor="message" className="label">{type !== "general" ? "Describe your component and what you need *" : "Message *"}</label>
        <textarea id="message" name="message" rows={5} required className="field resize-y" {...aria("message")} />{err("message")}
      </div>
      {isStaticExport ? (
        <p className="flex items-center gap-2 text-[14px] font-medium text-ink/85"><Paperclip className="size-4" aria-hidden /> Have a drawing or photo? Attach it in WhatsApp after the message opens.</p>
      ) : (
      <div>
        <label htmlFor="attachment" className="label">Attachment (drawing or photo — PDF, JPG, PNG, WebP, max 10 MB)</label>
        <label htmlFor="attachment" className="flex cursor-pointer items-center gap-3 border border-dashed border-ink/30 bg-mist px-4 py-3 text-[14px] font-medium text-ink/85 hover:border-steel-600">
          <Paperclip className="size-4" aria-hidden /> {fileName || "Choose a file (optional)"}
        </label>
        <input id="attachment" name="attachment" type="file" accept=".pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")} {...aria("attachment")} />
        {err("attachment")}
      </div>
      )}
      {state === "error" && <p role="alert" className="border-l-2 border-red-700 bg-red-50 px-4 py-3 text-[14px] text-red-800">{message}</p>}
      {/* DPDP Act 2023 consent notice, in the reader's language. The box starts unticked. */}
      <div className="rounded-[6px] border border-line bg-mist p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p lang={lang} className="text-[14px] font-semibold text-navy-900">{notice.title}</p>
          <div role="group" aria-label="Notice language" className="flex gap-1">
            {NOTICE_LANGS.map((l) => (
              <button key={l.code} type="button" lang={l.code} aria-pressed={lang === l.code} onClick={() => changeLang(l.code)}
                className={`min-h-9 rounded-[3px] px-2.5 text-[13px] font-medium ${lang === l.code ? "bg-navy-900 text-white" : "text-ink/80 hover:bg-white"}`}>{l.label}</button>
            ))}
          </div>
        </div>
        <div lang={lang} className="mt-2 grid gap-1.5 text-[14px] leading-relaxed text-ink/90">
          <p>{notice.collect}</p>
          <p>{notice.why}</p>
          <p>{notice.rights} <Link href="/privacy-request" target="_blank" className="underline">{notice.withdraw}</Link>, <a href={`mailto:${company.email}`} className="underline">{company.email}</a>.</p>
          <p>{notice.complain} {notice.otherLangs} <Link href="/privacy-policy" target="_blank" className="underline">{notice.full}</Link>.</p>
        </div>
        <label lang={lang} className="mt-4 flex items-start gap-3 text-[14px] font-medium leading-relaxed text-ink">
          <input ref={consentBox} type="checkbox" name="consent" value="yes" className="mt-1 size-[18px] shrink-0 accent-navy-900" {...aria("consent")} />
          <span>{notice.agree}</span>
        </label>
        {err("consent")}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-4">
        <Button type="submit" disabled={state === "sending"}>
          {state === "sending" ? <><Loader2 className="size-4 animate-spin" /> Sending…</> : isStaticExport ? <><MessageCircle aria-hidden className="size-4" /> Preview WhatsApp message</> : type === "quote" ? "Request Quote" : "Send Enquiry"}
        </Button>
      </div>
    </form>
    </>
  );
}
