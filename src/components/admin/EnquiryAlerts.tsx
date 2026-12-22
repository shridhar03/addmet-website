"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BellRing, BellOff, Inbox, X } from "lucide-react";
import { pollEnquiries } from "@/app/admin/actions";

type NewEnquiry = { id: string; reference: string; full_name: string; company_name: string | null; interest: string | null; created_at: string };
const POLL_MS = 15_000;

/** Short two-tone chime made in the browser, so there is no sound file to load. */
function chime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [880, 1320].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f; o.type = "sine";
      const t = ctx.currentTime + i * 0.18;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.4);
    });
    setTimeout(() => ctx.close(), 1200);
  } catch { /* sound is optional */ }
}

/**
 * Alerts the admin the moment a new enquiry arrives, while any admin page is open:
 * an on-screen card, a chime, a desktop notification (if allowed) and a count in the tab title.
 * Checks the server every 15 seconds (and straight away when the tab comes back into view).
 */
export function EnquiryAlerts({ onCount }: { onCount?: (n: number) => void }) {
  const router = useRouter();
  const [items, setItems] = useState<NewEnquiry[]>([]);
  const [perm, setPerm] = useState<NotificationPermission | "unsupported">("default");
  const seen = useRef(new Set<string>());
  const cursor = useRef<string | null>(null);
  const unread = useRef(0);
  const baseTitle = useRef("");

  // Keeps "(2) New enquiry" in the tab title, even after Next.js swaps the title on navigation/refresh.
  const applyTitle = useCallback(() => {
    const clean = document.title.replace(/^\(\d+\) New enquiry · /, "");
    baseTitle.current = clean;
    const want = unread.current ? `(${unread.current}) New enquiry · ${clean}` : clean;
    if (document.title !== want) document.title = want;
  }, []);
  useEffect(() => {
    const obs = new MutationObserver(() => { if (unread.current) applyTitle(); });
    obs.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => obs.disconnect();
  }, [applyTitle]);

  const announce = useCallback((e: NewEnquiry) => {
    if (seen.current.has(e.id)) return;
    seen.current.add(e.id);
    setItems((r) => [e, ...r].slice(0, 4));
    unread.current += 1; onCount?.(unread.current);
    applyTitle();
    chime();
    if ("Notification" in window && Notification.permission === "granted") {
      const n = new Notification(`New enquiry from ${e.full_name}`, {
        body: [e.company_name, e.interest].filter(Boolean).join(" · ") || e.reference,
        tag: e.id, icon: "/icon",
      });
      n.onclick = () => { window.focus(); router.push(`/admin/enquiries/${e.id}`); n.close(); };
    }
    router.refresh(); // updates lists and dashboard counts on the open page
  }, [onCount, router, applyTitle]);

  useEffect(() => {
    baseTitle.current = document.title;
    setPerm("Notification" in window ? Notification.permission : "unsupported");
    let stopped = false;
    const check = async () => {
      try {
        const r = await pollEnquiries(cursor.current);
        if (stopped) return;
        const first = cursor.current === null;
        cursor.current = r.cursor;
        if (!first) r.items.forEach(announce);
      } catch { /* offline or signed out: try again next time */ }
    };
    check();
    const poll = setInterval(check, POLL_MS);
    const onVisible = () => { if (document.visibilityState === "visible") check(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { stopped = true; clearInterval(poll); document.removeEventListener("visibilitychange", onVisible); };
  }, [announce]);

  const dismiss = (id: string) => setItems((r) => {
    const next = r.filter((x) => x.id !== id);
    if (!next.length) { unread.current = 0; onCount?.(0); applyTitle(); }
    return next;
  });

  async function enableDesktop() {
    if (!("Notification" in window)) return;
    const p = await Notification.requestPermission();
    setPerm(p);
    if (p === "granted") new Notification("Enquiry alerts are on", { body: "You'll be told here when a new enquiry arrives while the admin panel is open.", icon: "/icon" });
  }

  return (
    <>
      <div className={`fixed bottom-3 left-3 z-[45] rounded-[3px] ${perm === "granted" || perm === "unsupported" ? "hidden lg:block" : ""} bg-navy-900/95 px-3 text-[13px] text-white/75 shadow-lg lg:w-[232px] lg:bg-transparent lg:shadow-none`}>
        {perm === "default" && (
          <button type="button" onClick={enableDesktop} className="flex min-h-9 w-full items-center gap-2 text-left hover:text-white">
            <BellRing className="size-4" />Turn on enquiry alerts
          </button>
        )}
        {perm === "denied" && <p className="flex min-h-9 items-center gap-2 text-[12px] text-white/50"><BellOff className="size-4" />Desktop alerts blocked in browser</p>}
        {perm === "granted" && <p className="hidden min-h-9 items-center gap-2 text-[12px] text-white/55 lg:flex"><BellRing className="size-4" />Enquiry alerts on</p>}
      </div>

      <div aria-live="assertive" className="pointer-events-none fixed right-4 top-20 z-[70] grid w-[min(360px,calc(100vw-2rem))] gap-3 lg:top-5">
        {items.map((e) => (
          <div key={e.id} role="alert" className="pointer-events-auto border-l-4 border-gold-500 bg-white p-4 text-[14px] text-ink shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <p className="flex items-center gap-2 font-semibold text-navy-900"><Inbox className="size-4 text-steel-600" aria-hidden />New enquiry</p>
              <button type="button" aria-label="Dismiss" onClick={() => dismiss(e.id)} className="grid size-7 place-items-center text-ink/50 hover:text-ink"><X className="size-4" /></button>
            </div>
            <p className="mt-1 font-medium">{e.full_name}{e.company_name ? `, ${e.company_name}` : ""}</p>
            {e.interest && <p className="text-[13px] text-ink/65">{e.interest}</p>}
            <p className="mt-1 font-mono text-[11px] text-ink/45">{e.reference}</p>
            <Link href={`/admin/enquiries/${e.id}`} onClick={() => dismiss(e.id)} className="mt-3 inline-flex min-h-9 items-center rounded-[3px] bg-navy-900 px-3 text-[13px] font-semibold text-white hover:bg-navy-800">Open enquiry</Link>
          </div>
        ))}
      </div>
    </>
  );
}
