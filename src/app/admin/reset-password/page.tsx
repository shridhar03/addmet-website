"use client";
import Link from "next/link";
import { useState } from "react";
import { AuthCard } from "@/components/admin/AuthCard";
import { createClient } from "@/lib/supabase/browser";

export default function ResetPasswordPage() {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const email = String(new FormData(e.currentTarget).get("email"));
    await createClient().auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth/callback?next=/admin/update-password` });
    setSent(true); // same message whether or not the account exists (no account enumeration)
    setBusy(false);
  }
  return (
    <AuthCard title="Reset password">
      {sent ? <p className="text-[15px] text-ink/75">If that email belongs to an account, a reset link is on its way.</p> : (
        <form onSubmit={submit} className="grid gap-4">
          <div><label htmlFor="email" className="label">Email</label><input id="email" name="email" type="email" required className="field" /></div>
          <button disabled={busy} className="min-h-11 rounded-[3px] bg-navy-900 font-semibold text-white disabled:opacity-60">Send reset link</button>
        </form>
      )}
      <Link href="/admin/login" className="mt-5 block text-center text-[13px] text-steel-600 hover:underline">Back to sign in</Link>
    </AuthCard>
  );
}
