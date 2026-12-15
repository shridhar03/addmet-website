"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import { Button } from "@/components/ui/Button";

export function AccountSignIn() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [msg, setMsg] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const { error } = await createClient().auth.signInWithOtp({
      email, options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/account`, shouldCreateUser: true },
    });
    if (error) { setMsg(error.message); setState("error"); } else setState("sent");
  }
  if (state === "sent") return <p role="status" className="border border-line bg-white p-6">Check <strong>{email}</strong> for a sign-in link.</p>;
  return (
    <form onSubmit={submit} className="grid gap-4 border border-line bg-white p-6">
      <div><label htmlFor="acc-email" className="label">Email</label><input id="acc-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="field" autoComplete="email" /></div>
      {state === "error" && <p role="alert" className="text-[14px] text-red-700">{msg}</p>}
      <Button type="submit" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Email me a sign-in link"}</Button>
    </form>
  );
}
