import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="grid min-h-screen place-items-center bg-navy-900 px-5 py-12">
      <div aria-hidden className="hairline-grid fixed inset-0 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center"><Logo href={null} className="h-20 w-auto" priority /></div>
        <div className="bg-white p-8 shadow-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-steel-600">Administration</p>
          <h1 className="mt-2 text-2xl font-semibold text-navy-900">{title}</h1>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </main>
  );
}
