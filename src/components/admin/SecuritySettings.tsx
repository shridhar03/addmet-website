"use client";
import { useCallback, useEffect, useState } from "react";
import { KeyRound, Loader2, Plus, ShieldCheck, Smartphone, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { Panel } from "./ui";

type Factor = { id: string; friendly_name?: string; created_at: string };
type Enrolling = { id: string; qr: string; secret: string };

/**
 * Manage the admin's two-factor devices (TOTP authenticator apps) and password.
 * Adding a second phone as a backup means a lost phone doesn't lock the business out.
 * Supabase only allows these changes from a session that already passed 2FA (aal2).
 */
export function SecuritySettings({ email }: { email: string }) {
  const [factors, setFactors] = useState<Factor[] | null>(null);
  const [enrolling, setEnrolling] = useState<Enrolling | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await createClient().auth.mfa.listFactors();
    if (error) { setMsg({ ok: false, text: "Could not load your 2FA devices." }); return; }
    setFactors(data.totp.filter((f) => f.status === "verified"));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function startAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get("name") || "").trim() || "Backup phone";
    setBusy(true); setMsg(null);
    const supabase = createClient();
    // Clear any half-finished setup first.
    const { data: all } = await supabase.auth.mfa.listFactors();
    for (const f of all?.all.filter((f) => f.status === "unverified") ?? []) await supabase.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `${name} ${Date.now().toString(36).slice(-4)}` });
    setBusy(false);
    if (error || !data) { setMsg({ ok: false, text: error?.message ?? "Could not start setup." }); return; }
    setEnrolling({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  }

  async function confirmAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!enrolling) return;
    const code = String(new FormData(e.currentTarget).get("code") || "").replace(/\s/g, "");
    if (!/^\d{6}$/.test(code)) { setMsg({ ok: false, text: "Enter the 6-digit code from the new phone." }); return; }
    setBusy(true); setMsg(null);
    const { error } = await createClient().auth.mfa.challengeAndVerify({ factorId: enrolling.id, code });
    setBusy(false);
    if (error) { setMsg({ ok: false, text: "That code didn't work. Check the phone's time and try the newest code." }); return; }
    setEnrolling(null); setMsg({ ok: true, text: "Backup device added." }); load();
  }

  async function cancelAdd() {
    if (enrolling) await createClient().auth.mfa.unenroll({ factorId: enrolling.id });
    setEnrolling(null);
  }

  async function remove(f: Factor) {
    if (!factors || factors.length < 2) return;
    if (!window.confirm(`Remove "${f.friendly_name ?? "this device"}"? It will no longer be able to sign in.`)) return;
    setBusy(true); setMsg(null);
    const { error } = await createClient().auth.mfa.unenroll({ factorId: f.id });
    setBusy(false);
    if (error) { setMsg({ ok: false, text: error.message }); return; }
    setMsg({ ok: true, text: "Device removed." }); load();
  }

  async function changePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const pw = String(fd.get("password") || ""), again = String(fd.get("again") || "");
    if (pw.length < 12) { setMsg({ ok: false, text: "Use at least 12 characters." }); return; }
    if (pw !== again) { setMsg({ ok: false, text: "The two passwords don't match." }); return; }
    setBusy(true); setMsg(null);
    const { error } = await createClient().auth.updateUser({ password: pw });
    setBusy(false);
    if (error) { setMsg({ ok: false, text: error.message }); return; }
    form.reset(); setMsg({ ok: true, text: "Password changed." });
  }

  const btn = "inline-flex min-h-10 items-center justify-center gap-2 rounded-[3px] bg-navy-900 px-4 text-[14px] font-semibold text-white hover:bg-navy-800 disabled:opacity-60";

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {msg && <p role="status" className={`lg:col-span-2 border px-4 py-3 text-[14px] ${msg.ok ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-800"}`}>{msg.text}</p>}

      <Panel title="Two-factor devices">
        <p className="flex items-center gap-2 text-[14px] text-green-800"><ShieldCheck className="size-4" aria-hidden /> Two-factor authentication is on for {email}.</p>
        {factors === null ? <p className="mt-4 text-[14px] text-ink/55"><Loader2 className="inline size-4 animate-spin" /> Loading…</p> : (
          <ul className="mt-4 divide-y divide-line border border-line">
            {factors.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-3 px-4 py-3 text-[14px]">
                <span className="flex items-center gap-3"><Smartphone className="size-4 text-steel-600" aria-hidden />
                  <span><span className="font-medium text-navy-900">{f.friendly_name ?? "Authenticator app"}</span><br /><span className="text-[12px] text-ink/50">Added {new Date(f.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span></span>
                </span>
                {factors.length > 1
                  ? <button type="button" disabled={busy} onClick={() => remove(f)} className="inline-flex items-center gap-1 text-[13px] text-ink/60 hover:text-red-700"><Trash2 className="size-3.5" />Remove</button>
                  : <span className="text-[12px] text-ink/45">Only device</span>}
              </li>
            ))}
          </ul>
        )}
        {factors?.length === 1 && <p className="mt-3 text-[13px] text-amber-800">Add a backup phone. If this phone is lost, the backup is the only way back in without contacting your developer.</p>}

        {enrolling ? (
          <form onSubmit={confirmAdd} className="mt-6 grid gap-3">
            <p className="font-semibold text-navy-900">Scan this with the new phone&apos;s authenticator app</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={enrolling.qr} alt="QR code for the authenticator app" width={180} height={180} className="mx-auto rounded bg-white p-2" />
            <p className="text-center text-[12px] text-ink/55">Can&apos;t scan? Key: <code className="select-all break-all font-mono text-ink">{enrolling.secret}</code></p>
            <label htmlFor="code" className="label">6-digit code from the new phone</label>
            <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required className="field text-center font-mono text-xl tracking-[0.4em]" />
            <div className="flex gap-3"><button disabled={busy} className={btn}>{busy && <Loader2 className="size-4 animate-spin" />}Add device</button>
              <button type="button" onClick={cancelAdd} className="text-[13px] text-steel-600 hover:underline">Cancel</button></div>
          </form>
        ) : (
          <form onSubmit={startAdd} className="mt-6 flex flex-wrap items-end gap-3">
            <div className="grow"><label htmlFor="name" className="label">Device name</label><input id="name" name="name" placeholder="e.g. Office phone" maxLength={40} className="field" /></div>
            <button disabled={busy} className={btn}><Plus className="size-4" />Add a device</button>
          </form>
        )}
      </Panel>

      <Panel title="Change password">
        <form onSubmit={changePassword} className="grid gap-4">
          <div><label htmlFor="password" className="label">New password</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required className="field" /></div>
          <div><label htmlFor="again" className="label">Type it again</label><input id="again" name="again" type="password" autoComplete="new-password" minLength={12} required className="field" /></div>
          <button disabled={busy} className={btn}><KeyRound className="size-4" />Change password</button>
        </form>
      </Panel>
    </div>
  );
}
