import type { ReactNode } from "react";

export function AdminHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-2xl font-semibold text-navy-900">{title}</h1>{description && <p className="mt-1 max-w-2xl text-[14px] text-ink/60">{description}</p>}</div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
export function Panel({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return <section className={`border border-line bg-white ${className}`}>{title && <h2 className="border-b border-line px-5 py-3 text-[14px] font-semibold text-navy-900">{title}</h2>}<div className="p-5">{children}</div></section>;
}
const tone: Record<string, string> = {
  new: "bg-steel-500/10 text-steel-600", contacted: "bg-amber-100 text-amber-800", in_discussion: "bg-violet-100 text-violet-800",
  quotation_sent: "bg-sky-100 text-sky-800", converted: "bg-green-100 text-green-800", closed: "bg-gray-100 text-gray-600",
  pending_payment: "bg-amber-100 text-amber-800", paid: "bg-green-100 text-green-800", processing: "bg-sky-100 text-sky-800",
  shipped: "bg-violet-100 text-violet-800", delivered: "bg-green-100 text-green-800", cancelled: "bg-gray-100 text-gray-600",
  refunded: "bg-gray-100 text-gray-600", payment_failed: "bg-red-100 text-red-800", published: "bg-green-100 text-green-800",
  draft: "bg-amber-100 text-amber-800", archived: "bg-gray-100 text-gray-600", captured: "bg-green-100 text-green-800", failed: "bg-red-100 text-red-800", created: "bg-gray-100 text-gray-600",
};
export function StatusBadge({ status }: { status: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-medium capitalize ${tone[status] ?? "bg-gray-100 text-gray-700"}`}>{status.replace(/_/g, " ")}</span>;
}
export function LinkButton({ href, children, primary = false }: { href: string; children: ReactNode; primary?: boolean }) {
  return <a href={href} className={`inline-flex min-h-10 items-center gap-2 rounded-[3px] px-4 text-[14px] font-semibold ${primary ? "bg-navy-900 text-white hover:bg-navy-800" : "border border-line bg-white text-navy-900 hover:border-steel-600"}`}>{children}</a>;
}
export const th = "px-4 py-3 text-left text-[12px] font-medium uppercase tracking-wide text-ink/55";
export const td = "px-4 py-3 text-[14px]";
export function Empty({ children }: { children: ReactNode }) { return <p className="p-10 text-center text-[14px] text-ink/55">{children}</p>; }
