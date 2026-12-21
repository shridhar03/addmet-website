"use client";
import { useActionState, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useFormStatus } from "react-dom";
import { Loader2, ShieldCheck } from "lucide-react";
import { cancelSignIn, signInWithPassword, verifySecondFactor, type LoginState } from "./actions";

/**
 * Admin sign-in with mandatory two-factor authentication (authenticator app).
 * Step 1: email + password. Step 2: 6-digit code (the first time: scan a QR code to set it up).
 * The server only grants admin access after step 2.
 */
function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[3px] bg-navy-900 font-semibold text-white hover:bg-navy-800 disabled:opacity-60">
      {pending && <Loader2 className="size-4 animate-spin" />}{label}
    </button>
  );
}

export function LoginForm({ initial }: { initial: LoginState }) {
  const router = useRouter();
  const params = useSearchParams();
  const [step, setStep] = useState<LoginState>(initial);
  const [pwState, pwAction] = useActionState(signInWithPassword, initial);
  const [codeState, codeAction] = useActionState(verifySecondFactor, initial);

  useEffect(() => { setStep(pwState); }, [pwState]);
  useEffect(() => { setStep(codeState); }, [codeState]);
  useEffect(() => {
    if (step.step !== "done") return;
    const next = params.get("next");
    router.replace(next && next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
    router.refresh();
  }, [step, params, router]);

  const cancel = async () => setStep(await cancelSignIn());
  const error = "error" in step && step.error ? <p role="alert" className="text-[14px] text-red-700">{step.error}</p> : null;
  const codeField = (
    <div>
      <label htmlFor="code" className="label">6-digit code</label>
      <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]*" maxLength={7} required autoFocus className="field text-center font-mono text-xl tracking-[0.4em]" />
    </div>
  );

  if (step.step === "done") return <p className="flex items-center gap-2 text-[14px] text-ink/70"><Loader2 className="size-4 animate-spin" />Signing in…</p>;

  if (step.step === "mfa-enroll") {
    return (
      <form action={codeAction} className="grid gap-4">
        <p className="flex items-center gap-2 font-semibold text-navy-900"><ShieldCheck className="size-5 text-steel-600" aria-hidden /> Set up two-factor authentication</p>
        <ol className="ml-5 list-decimal space-y-1 text-[14px] text-ink/70">
          <li>Install an authenticator app (Google Authenticator, Microsoft Authenticator or Authy).</li>
          <li>Scan this QR code with it.</li>
          <li>Type the 6-digit code it shows.</li>
        </ol>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={step.enrollment.qr} alt="QR code for your authenticator app" width={200} height={200} className="mx-auto rounded bg-white p-2" />
        <p className="text-center text-[12px] text-ink/55">Can&apos;t scan? Enter this key: <code className="select-all break-all font-mono text-ink">{step.enrollment.secret}</code></p>
        {codeField}
        {error}
        <Submit label="Turn on 2FA and sign in" />
        <button type="button" onClick={cancel} className="text-[13px] text-steel-600 hover:underline">Cancel</button>
      </form>
    );
  }

  if (step.step === "mfa-verify") {
    return (
      <form action={codeAction} className="grid gap-4">
        <p className="flex items-center gap-2 font-semibold text-navy-900"><ShieldCheck className="size-5 text-steel-600" aria-hidden /> Two-factor authentication</p>
        <p className="text-[14px] text-ink/70">Open your authenticator app and enter the current code for ADD MET Admin.</p>
        {codeField}
        {error}
        <Submit label="Verify" />
        <button type="button" onClick={cancel} className="text-[13px] text-steel-600 hover:underline">Use a different account</button>
      </form>
    );
  }

  return (
    <form action={pwAction} className="grid gap-4">
      <div><label htmlFor="email" className="label">Email</label><input id="email" name="email" type="email" required autoComplete="username" defaultValue={step.email} key={step.email ?? ""} className="field" /></div>
      <div><label htmlFor="password" className="label">Password</label><input id="password" name="password" type="password" required autoComplete="current-password" className="field" /></div>
      {error}
      <Submit label="Sign in" />
      <p className="text-center text-[12px] text-ink/50">Forgot your password or lost your phone? Ask your website developer to reset it.</p>
    </form>
  );
}
