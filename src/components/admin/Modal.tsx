"use client";
import { useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function Modal({ trigger, title, children, triggerClassName }: { trigger: ReactNode; title: string; children: ReactNode; triggerClassName?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className={triggerClassName}>{trigger}</button>
      <dialog ref={ref} className="m-auto w-[min(94vw,560px)] rounded-[4px] p-0 shadow-2xl backdrop:bg-navy-950/60">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="font-semibold text-navy-900">{title}</h2>
          <button type="button" aria-label="Close" onClick={() => ref.current?.close()} className="grid size-9 place-items-center hover:bg-mist"><X className="size-4" /></button>
        </div>
        <div className="p-6">{children}</div>
      </dialog>
    </>
  );
}
