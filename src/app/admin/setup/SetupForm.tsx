"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { createFirstAdmin } from "./actions";

function Submit() {
  const { pending } = useFormStatus();
  return <button disabled={pending} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[3px] bg-navy-900 font-semibold text-white hover:bg-navy-800 disabled:opacity-60">{pending && <Loader2 className="size-4 animate-spin" />}Create account</button>;
}

export function SetupForm({ token }: { token: string }) {
  const [state, action] = useActionState(createFirstAdmin.bind(null, token), null);
  return (
    <form action={action} className="grid gap-4">
      <div><label htmlFor="email" className="label">Admin email</label><input id="email" name="email" type="email" required autoComplete="username" defaultValue={state?.email} key={state?.email} className="field" /></div>
      <div><label htmlFor="password" className="label">Password (at least 12 characters)</label><input id="password" name="password" type="password" minLength={12} required autoComplete="new-password" className="field" /></div>
      <div><label htmlFor="again" className="label">Type it again</label><input id="again" name="again" type="password" minLength={12} required autoComplete="new-password" className="field" /></div>
      {state?.error && <p role="alert" className="text-[14px] text-red-700">{state.error}</p>}
      <Submit />
    </form>
  );
}
