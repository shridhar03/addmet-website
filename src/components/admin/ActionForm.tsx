"use client";
import { useActionState, useEffect, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import type { ActionState } from "@/app/admin/actions";
import { useToast } from "./Toaster";

export function SubmitButton({ children, className = "" }: { children: ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-[3px] bg-navy-900 px-4 text-[14px] font-semibold text-white hover:bg-navy-800 disabled:opacity-60 ${className}`}>
      {pending && <Loader2 className="size-4 animate-spin" />}{children}
    </button>
  );
}

/** Form bound to a server action; shows the result as a toast. */
export function ActionForm({ action, children, className, resetOnSuccess = false }: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>; children: ReactNode; className?: string; resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useActionState(action, null);
  const toast = useToast();
  useEffect(() => {
    if (!state) return;
    toast(state.ok, state.message);
    if (state.ok && resetOnSuccess) (document.activeElement as HTMLElement | null)?.closest("form")?.reset();
  }, [state, toast, resetOnSuccess]);
  return <form action={formAction} className={className}>{children}</form>;
}
