"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, Plus, ShieldCheck, Smartphone, Trash2 } from "lucide-react";
import { beginAddDevice, cancelAddDevice, changePassword as changePasswordAction, confirmAddDevice, removeDevice, type DeviceView } from "@/app/admin/(panel)/security/actions";
import { Panel } from "./ui";

type Enrolling = { id: string; qr: string; secret: string };

/**
 * Manage the admin's two-factor devices (TOTP authenticator apps) and password.
 * Adding a second phone as a backup means a lost phone doesn't lock the business out.
 * The server only allows these changes from a session that already passed 2FA.
 */
export function SecuritySettings({ email, initialDevices }: { email: string; initialDevices: DeviceView[] }) {
  const router = useRouter();
  const factors = initialDevices;
  const [enrolling, setEnrolling] = useState<Enrolling | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const done = (r: { ok: boolean; message?: string }) => { setMsg(r.message ? { ok: r.ok, text: r.message } : null); router.refresh(); };

  async function startAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get("name") || "");
    setBusy(true); setMsg(null);
    const r = await beginAddDevice(name).catch(() => ({ ok: false as const, message: "Could not start setup." }));
    setBusy(false);
    if (!r.ok || !r.data) { setMsg({ ok: false, text: r.ok ? "Could not start setup." : r.message }); return; }
    setEnrolling({ id: r.data.factorId, qr: r.data.qr, secret: r.data.secret });
  }

  async function confirmAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!enrolling) return;
    const code = String(new FormData(e.currentTarget).get("code") || "").replace(/\s/g, "");
    if (!/^\d{6}$/.test(code)) { setMsg({ ok: false, text: "Enter the 6-digit code from the new phone." }); return; }
    setBusy(true); setMsg(null);
    const r = await confirmAddDevice(enrolling.id, code);
    setBusy(false);
    if (r.ok) setEnrolling(null);
    done(r);
  }

  async function cancelAdd() {
    if (enrolling) await cancelAddDevice(enrolling.id);
    setEnrolling(null);
  }

  async function remove(f: DeviceView) {
    if (factors.length < 2) return;
    if (!window.confirm(`Remove "${f.name}"? It will no longer be able to sign in.`)) return;
    setBusy(true); setMsg(null);
    done(await removeDevice(f.id));
    setBusy(false);
  }

  async function changePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const current = String(fd.get("current") || ""), pw = String(fd.get("password") || ""), again = String(fd.get("again") || "");
    if (pw.length < 12) { setMsg({ ok: false, text: "Use at least 12 characters." }); return; }
    if (pw !== again) { setMsg({ ok: false, text: "The two new passwords don't match." }); return; }
    setBusy(true); setMsg(null);
    const r = await changePasswordAction(current, pw);
    setBusy(false);
    if (r.ok) form.reset();
    setMsg({ ok: r.ok, text: r.message ?? "" });
  }

  const btn = "inline-flex min-h-10 items-center justify-center gap-2 rounded-[3px] bg-navy-900 px-4 text-[14px] font-semibold text-white hover:bg-navy-800 disabled:opacity-60";

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {msg && <p role="status" className={`lg:col-span-2 border px-4 py-3 text-[14px] ${msg.ok ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-800"}`}>{msg.text}</p>}

      <Panel title="Two-factor devices">
        <p className="flex items-center gap-2 text-[14px] text-green-800"><ShieldCheck className="size-4" aria-hidden /> Two-factor authentication is on for {email}.</p>
        {(
          <ul className="mt-4 divide-y divide-line border border-line">
            {factors.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-3 px-4 py-3 text-[14px]">
                <span className="flex items-center gap-3"><Smartphone className="size-4 text-steel-600" aria-hidden />
                  <span><span className="font-medium text-navy-900">{f.name}</span><br /><span className="text-[12px] text-ink/50">Added {new Date(f.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span></span>
                </span>
                {factors.length > 1
                  ? <button type="button" disabled={busy} onClick={() => remove(f)} className="inline-flex items-center gap-1 text-[13px] text-ink/60 hover:text-red-700"><Trash2 className="size-3.5" />Remove</button>
                  : <span className="text-[12px] text-ink/45">Only device</span>}
              </li>
            ))}
          </ul>
        )}
        {factors.length === 1 && <p className="mt-3 text-[13px] text-amber-800">Add a backup phone. If this phone is lost, the backup is the only way back in without asking your developer to reset it.</p>}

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
          <div><label htmlFor="current" className="label">Current password</label><input id="current" name="current" type="password" autoComplete="current-password" required className="field" /></div>
          <div><label htmlFor="password" className="label">New password (at least 12 characters)</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required className="field" /></div>
          <div><label htmlFor="again" className="label">Type it again</label><input id="again" name="again" type="password" autoComplete="new-password" minLength={12} required className="field" /></div>
          <button disabled={busy} className={btn}><KeyRound className="size-4" />Change password</button>
        </form>
      </Panel>
    </div>
  );
}
