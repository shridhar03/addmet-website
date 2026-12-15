"use client";
import { useEffect, useRef, type ReactNode } from "react";

/** Subtle GSAP ScrollTrigger parallax. Disabled for reduced-motion users. */
export function Parallax({ children, amount = 60, className = "" }: { children: ReactNode; amount?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let ctx: { revert: () => void } | undefined;
    let cancelled = false;
    (async () => {
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      if (cancelled || !ref.current) return;
      gsap.registerPlugin(ScrollTrigger);
      ctx = gsap.context(() => {
        gsap.fromTo(ref.current, { y: -amount / 2 }, {
          y: amount / 2, ease: "none",
          scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true },
        });
      });
    })();
    return () => { cancelled = true; ctx?.revert(); };
  }, [amount]);
  return <div ref={ref} className={className}>{children}</div>;
}
