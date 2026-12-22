"use client";
import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { isStaticExport } from "@/lib/basePath";
import { PRIVACY_REPLY_DAYS, PRIVACY_REQUEST_TYPES, privacyRequestSchema, type PrivacyRequestType } from "@/lib/privacy";

/** Lets a person withdraw consent or use their data rights without having to write an email. */
export function PrivacyRequestForm({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [mail, setMail] = useState("");
  const [reference, setReference] = useState("");

  async function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setMessage(""); setMail("");
    const parsed = privacyRequestSchema.safeParse(data);
    if (!parsed.success) {
      const e: Record<string, string> = {};
      for (const i of parsed.error.issues) e[String(i.path[0])] ??= i.message;
      setErrors(e);
      form.querySelector<HTMLElement>(`[name="${Object.keys(e)[0]}"]`)?.focus();
      return;
    }
    setErrors({});
    const mailto = `mailto:${email}?subject=${encodeURIComponent("Data request")}&body=${encodeURIComponent(
      [PRIVACY_REQUEST_TYPES[data.requestType as PrivacyRequestType], `Name: ${data.fullName}`, `Email: ${data.email}`,
        ...(data.enquiryReference ? [`Enquiry reference: ${data.enquiryReference}`] : []), ...(data.details ? ["", data.details] : [])].join("\n"))}`;
    // Static copy of the site has no server to save to: hand the request to the person's email app.
    if (isStaticExport) { setMessage("Your request is ready to send by email."); setMail(mailto); return; }
    setState("sending");
    try {
      const res = await fetch("/api/privacy-requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const json = await res.json().catch(() => ({}));
      if (res.ok) { setReference(json.reference); setState("done"); return; }
      if (json.fieldErrors) setErrors(json.fieldErrors);
      else setMail(mailto);
      setMessage(json.error || "Something went wrong. Please try again or email us.");
    } catch {
      setMessage("Network error. Please try again or email us."); setMail(mailto);
    }
    setState("idle");
  }

  if (state === "done") {
    return (
      <div role="status" className="rounded-[6px] border border-line bg-white p-6 sm:p-10">
        <CheckCircle2 className="size-10 text-steel-600" aria-hidden />
        <h2 className="mt-5 text-2xl font-semibold text-navy-900">We have received your request.</h2>
        <p className="mt-3 text-ink/80">Your reference is <strong className="font-mono text-navy-900">{reference}</strong>. We will reply to your email within {PRIVACY_REPLY_DAYS} days. We may first ask you to confirm that the data is yours.</p>
      </div>
    );
  }

  const err = (k: string) => errors[k] && <p id={`${k}-err`} className="mt-1.5 text-[13px] font-medium text-red-700">{errors[k]}</p>;
  const aria = (k: string) => ({ "aria-invalid": Boolean(errors[k]) || undefined, "aria-describedby": errors[k] ? `${k}-err` : undefined });
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5 rounded-[6px] border border-line bg-white p-5 sm:p-10">
      <div aria-hidden className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div>
        <label htmlFor="requestType" className="label">What would you like us to do? *</label>
        <select id="requestType" name="requestType" defaultValue="" required className="field" {...aria("requestType")}>
          <option value="" disabled>Select</option>
          {Object.entries(PRIVACY_REQUEST_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        {err("requestType")}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label htmlFor="fullName" className="label">Full name *</label><input id="fullName" name="fullName" autoComplete="name" maxLength={120} required className="field" {...aria("fullName")} />{err("fullName")}</div>
        <div><label htmlFor="email" className="label">Email used in your enquiry *</label><input id="email" name="email" type="email" inputMode="email" autoComplete="email" maxLength={200} required className="field" {...aria("email")} />{err("email")}</div>
      </div>
      <div><label htmlFor="enquiryReference" className="label">Enquiry reference (if you have it)</label><input id="enquiryReference" name="enquiryReference" maxLength={20} placeholder="ENQ-1A2B3C4D" className="field" {...aria("enquiryReference")} />{err("enquiryReference")}</div>
      <div><label htmlFor="details" className="label">Details</label><textarea id="details" name="details" rows={4} maxLength={3000} className="field resize-y" {...aria("details")} />{err("details")}</div>
      <p className="text-[14px] leading-relaxed text-ink/80">We use these details only to handle this request and to keep a record that we did.</p>
      {message && (
        <p role="alert" className="border-l-2 border-gold-500 bg-gold-400/10 px-4 py-3 text-[14px] text-ink">
          {message} {mail && <a href={mail} className="font-semibold text-navy-900 underline">Send it by email</a>}
        </p>
      )}
      <div className="flex justify-end">
        <Button type="submit" disabled={state === "sending"}>{state === "sending" ? <><Loader2 className="size-4 animate-spin" /> Sending…</> : "Send request"}</Button>
      </div>
    </form>
  );
}
