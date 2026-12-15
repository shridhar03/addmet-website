"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthCard } from "@/components/admin/AuthCard";
import { createClient } from "@/lib/supabase/browser";

export default function UpdatePasswordPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const pw = String(fd.get("password")), confirm = String(fd.get("confirm"));
    if (pw.length < 12) return setError("Use at least 12 characters.");
    if (pw !== confirm) return setError("Passwords do not match.");
    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setError(error.message.includes("session") ? "This reset link has expired. Request a new one." : error.message);
    router.replace("/admin");
  }
  return (
    <AuthCard title="Set a new password">
      <form onSubmit={submit} className="grid gap-4">
        <div><label htmlFor="password" className="label">New password (min. 12 characters)</label><input id="password" name="password" type="password" required minLength={12} autoComplete="new-password" className="field" /></div>
        <div><label htmlFor="confirm" className="label">Confirm password</label><input id="confirm" name="confirm" type="password" required autoComplete="new-password" className="field" /></div>
        {error && <p role="alert" className="text-[14px] text-red-700">{error}</p>}
        <button disabled={busy} className="min-h-11 rounded-[3px] bg-navy-900 font-semibold text-white disabled:opacity-60">Update password</button>
      </form>
    </AuthCard>
  );
}
