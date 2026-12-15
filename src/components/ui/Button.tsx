import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";

/**
 * Buttons with a "venom" liquid hover: gooey blobs rise from the bottom,
 * merge (SVG goo filter, defined once in the root layout) and flood the
 * button in the accent colour. It also plays on keyboard focus.
 */
type Variant = "gold" | "outline-light" | "outline-dark" | "dark" | "ghost";
const styles: Record<Variant, string> = {
  gold: "venom bg-gold-400 text-navy-900 [--venom:var(--color-navy-900)] [--venom-ink:#fff] shadow-[inset_0_-2px_0_rgba(0,0,0,0.15)]",
  "outline-light": "venom border border-white/30 text-white [--venom:var(--color-gold-400)] [--venom-ink:var(--color-navy-900)] hover:border-gold-400",
  "outline-dark": "venom border border-ink/25 text-ink [--venom:var(--color-navy-900)] [--venom-ink:#fff] hover:border-navy-900",
  dark: "venom bg-navy-900 text-white [--venom:var(--color-gold-400)] [--venom-ink:var(--color-navy-900)]",
  ghost: "text-steel-600 hover:text-navy-900 px-0",
};
const base =
  "group relative isolate inline-flex items-center justify-center gap-2 overflow-hidden rounded-[999px] px-6 py-3 text-[14px] font-semibold tracking-wide transition-[color,border-color,transform] duration-500 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 min-h-11";

function Goo({ variant }: { variant: Variant }) {
  if (variant === "ghost") return null;
  return (
    <span aria-hidden className="venom__goo">
      <span /><span /><span /><span /><span />
    </span>
  );
}

export function ButtonLink({ href, variant = "gold", children, arrow = true, className = "", ...rest }: {
  href: string; variant?: Variant; children: ReactNode; arrow?: boolean; className?: string;
} & Omit<ComponentProps<typeof Link>, "href">) {
  return (
    <Link href={href} className={`${base} ${variant === "ghost" ? "rounded-none" : ""} ${styles[variant]} ${className}`} {...rest}>
      <Goo variant={variant} />
      <span className="relative inline-flex items-center gap-2">
        {children}
        {arrow && <ArrowUpRight aria-hidden className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />}
      </span>
    </Link>
  );
}

export function Button({ variant = "gold", className = "", children, ...rest }: { variant?: Variant } & ComponentProps<"button">) {
  return (
    <button className={`${base} ${styles[variant]} ${className}`} {...rest}>
      <Goo variant={variant} />
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </button>
  );
}
