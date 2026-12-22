import type { CSSProperties, ReactNode } from "react";

/** Subtle scroll-driven parallax in CSS; browsers without support show the content still. */
export function Parallax({ children, amount = 60, className = "" }: { children: ReactNode; amount?: number; className?: string }) {
  return <div className={`parallax ${className}`} style={{ "--p": `${amount / 2}px` } as CSSProperties}>{children}</div>;
}
