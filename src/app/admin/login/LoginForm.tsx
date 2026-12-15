"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";

function Form() {
  const router = useRouter();
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(params.get("error") === "forbidden" ? "This account does not have admin access." : "");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true); setError("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email: String(fd.get("email")), password: String(fd.get("password")) });
    if (error) { setError("Invalid email or password."); setBusy(false); return; }
    const { data: isAdmin } = await supabase.rpc("is_admin");
    if (!isAdmin) { await supabase.auth.signOut(); setError("This account does not have admin access."); setBusy(false); return; }
    const next = params.get("next");
    router.replace(next && next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <div><label htmlFor="email" className="label">Email</label><input id="email" name="email" type="email" required autoComplete="username" className="field" /></div>
      <div><label htmlFor="password" className="label">Password</label><input id="password" name="password" type="password" required autoComplete="current-password" className="field" /></div>
      {error && <p role="alert" className="text-[14px] text-red-700">{error}</p>}
      <button disabled={busy} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[3px] bg-navy-900 font-semibold text-white hover:bg-navy-800 disabled:opacity-60">{busy && <Loader2 className="size-4 animate-spin" />}Sign in</button>
      <Link href="/admin/reset-password" className="text-center text-[13px] text-steel-600 hover:underline">Forgot password?</Link>
    </form>
  );
}
export function LoginForm() { return <Suspense><Form /></Suspense>; }
