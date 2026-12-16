"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";

type Step = "password" | "mfa-verify" | "mfa-enroll";

/**
 * Admin sign-in with mandatory two-factor authentication (TOTP authenticator app).
 * Step 1: email + password. Step 2: 6-digit code (or, the first time, scan a QR code to set it up).
 * The database only lets an admin read or change data once the session has passed step 2 (aal2).
 */
function Form() {
  const router = useRouter();
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<Step>("password");
  const [factorId, setFactorId] = useState("");
  const [qr, setQr] = useState("");
  const [secret, setSecret] = useState("");
  const [error, setError] = useState(params.get("error") === "forbidden" ? "This account does not have admin access." : "");

  const goNext = () => {
    const next = params.get("next");
    router.replace(next && next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
    router.refresh();
  };

  /** After the password step (or on return with a half-finished sign-in), work out the 2FA step. */
  async function toSecondFactor() {
    const supabase = createClient();
    const { data: isAdmin } = await supabase.rpc("is_admin_user");
    if (!isAdmin) { await supabase.auth.signOut(); setError("This account does not have admin access."); setStep("password"); return; }
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel === "aal2") { goNext(); return; }
    const { data: factors, error: fErr } = await supabase.auth.mfa.listFactors();
    if (fErr) { setError("Could not load two-factor settings. Please try again."); return; }
    const verified = factors.totp.find((f) => f.status === "verified");
    if (verified) { setFactorId(verified.id); setStep("mfa-verify"); return; }
    // First sign-in: remove any half-finished setup, then start a fresh one.
    for (const f of factors.all.filter((f) => f.status === "unverified")) await supabase.auth.mfa.unenroll({ factorId: f.id });
    const { data: enroll, error: eErr } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `Admin ${new Date().toISOString().slice(0, 10)}` });
    if (eErr || !enroll) { setError("Could not start two-factor setup. Please try again."); return; }
    setFactorId(enroll.id); setQr(enroll.totp.qr_code); setSecret(enroll.totp.secret); setStep("mfa-enroll");
  }

  // Signed in with a password but not yet verified the code (e.g. sent back here by the admin guard).
  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) { setBusy(true); await toSecondFactor(); setBusy(false); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submitPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true); setError("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email: String(fd.get("email")), password: String(fd.get("password")) });
    if (error) { setError("Invalid email or password."); setBusy(false); return; }
    await toSecondFactor();
    setBusy(false);
  }

  async function submitCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get("code") || "").replace(/\s/g, "");
    if (!/^\d{6}$/.test(code)) { setError("Enter the 6-digit code from your authenticator app."); return; }
    setBusy(true); setError("");
    const supabase = createClient();
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
    if (error) { setError("That code didn't work. Check the time on your phone and try the newest code."); setBusy(false); return; }
    goNext();
  }

  async function cancel() {
    await createClient().auth.signOut();
    setStep("password"); setError(""); setQr(""); setSecret("");
  }

  const button = (label: string) => (
    <button disabled={busy} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[3px] bg-navy-900 font-semibold text-white hover:bg-navy-800 disabled:opacity-60">
      {busy && <Loader2 className="size-4 animate-spin" />}{label}
    </button>
  );
  const codeField = (
    <div>
      <label htmlFor="code" className="label">6-digit code</label>
      <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]*" maxLength={7} required autoFocus className="field text-center font-mono text-xl tracking-[0.4em]" />
    </div>
  );

  if (step === "mfa-enroll") {
    return (
      <form onSubmit={submitCode} className="grid gap-4">
        <p className="flex items-center gap-2 font-semibold text-navy-900"><ShieldCheck className="size-5 text-steel-600" aria-hidden /> Set up two-factor authentication</p>
        <ol className="ml-5 list-decimal space-y-1 text-[14px] text-ink/70">
          <li>Install an authenticator app (Google Authenticator, Microsoft Authenticator or Authy).</li>
          <li>Scan this QR code with it.</li>
          <li>Type the 6-digit code it shows.</li>
        </ol>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr && <img src={qr} alt="QR code for your authenticator app" width={180} height={180} className="mx-auto rounded bg-white p-2" />}
        <p className="text-center text-[12px] text-ink/55">Can&apos;t scan? Enter this key: <code className="select-all break-all font-mono text-ink">{secret}</code></p>
        {codeField}
        {error && <p role="alert" className="text-[14px] text-red-700">{error}</p>}
        {button("Turn on 2FA and sign in")}
        <button type="button" onClick={cancel} className="text-[13px] text-steel-600 hover:underline">Cancel</button>
      </form>
    );
  }

  if (step === "mfa-verify") {
    return (
      <form onSubmit={submitCode} className="grid gap-4">
        <p className="flex items-center gap-2 font-semibold text-navy-900"><ShieldCheck className="size-5 text-steel-600" aria-hidden /> Two-factor authentication</p>
        <p className="text-[14px] text-ink/70">Open your authenticator app and enter the current code for ADD MET.</p>
        {codeField}
        {error && <p role="alert" className="text-[14px] text-red-700">{error}</p>}
        {button("Verify")}
        <button type="button" onClick={cancel} className="text-[13px] text-steel-600 hover:underline">Use a different account</button>
      </form>
    );
  }

  return (
    <form onSubmit={submitPassword} className="grid gap-4">
      <div><label htmlFor="email" className="label">Email</label><input id="email" name="email" type="email" required autoComplete="username" className="field" /></div>
      <div><label htmlFor="password" className="label">Password</label><input id="password" name="password" type="password" required autoComplete="current-password" className="field" /></div>
      {error && <p role="alert" className="text-[14px] text-red-700">{error}</p>}
      {button("Sign in")}
      <Link href="/admin/reset-password" className="text-center text-[13px] text-steel-600 hover:underline">Forgot password?</Link>
    </form>
  );
}
export function LoginForm() { return <Suspense><Form /></Suspense>; }
