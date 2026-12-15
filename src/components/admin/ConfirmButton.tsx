"use client";
import { useRef, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { ActionState } from "@/app/admin/actions";
import { useToast } from "./Toaster";

/** Destructive action guarded by a native <dialog> confirmation. */
export function ConfirmButton({ action, title, body, children, redirectTo, className = "" }: {
  action: () => Promise<ActionState>; title: string; body: string; children: ReactNode; redirectTo?: string; className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className={className || "inline-flex min-h-10 items-center rounded-[3px] border border-red-200 px-3 text-[13px] font-medium text-red-700 hover:bg-red-50"}>{children}</button>
      <dialog ref={ref} className="m-auto w-[min(92vw,420px)] rounded-[4px] p-0 shadow-2xl backdrop:bg-navy-950/60">
        <div className="p-6">
          <h2 className="text-lg font-semibold text-navy-900">{title}</h2>
          <p className="mt-2 text-[14px] text-ink/70">{body}</p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => ref.current?.close()} className="min-h-10 rounded-[3px] border border-line px-4 text-[14px]">Cancel</button>
            <button
              type="button" disabled={pending}
              onClick={() => start(async () => {
                const r = await action();
                ref.current?.close();
                if (r) toast(r.ok, r.message);
                if (r?.ok && redirectTo) router.push(redirectTo);
              })}
              className="min-h-10 rounded-[3px] bg-red-700 px-4 text-[14px] font-semibold text-white disabled:opacity-60"
            >{pending ? "Working…" : "Confirm"}</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
