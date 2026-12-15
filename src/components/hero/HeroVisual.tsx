"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";

const LogoScene = dynamic(() => import("./LogoScene"), { ssr: false, loading: () => <StaticLogo /> });

/** Static fallback: while loading, without WebGL, or for reduced motion / data saver. */
export function StaticLogo() {
  return (
    <div className="grid h-full w-full place-items-center md:justify-end md:pr-[8%]">
      <div className="w-[min(86%,420px)] [transform:perspective(900px)_rotateY(-14deg)_rotateX(4deg)] drop-shadow-[0_30px_40px_rgba(0,0,0,0.45)]">
        <BrandLogo className="h-auto w-full" />
      </div>
    </div>
  );
}

function canUseWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}

export function HeroVisual({ progress }: { progress: MutableRefObject<number> }) {
  const ref = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"static" | "3d">("static");
  const [lowPower, setLowPower] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const conn = (navigator as any).connection;
    if (reduce || conn?.saveData || !canUseWebGL()) return;
    setLowPower((navigator.hardwareConcurrency || 4) <= 4 || window.innerWidth < 768);
    const start = () => setMode("3d");
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(start, { timeout: 1500 });
    else setTimeout(start, 600);
  }, []);

  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.01 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="h-full w-full">
      {mode === "3d" ? <LogoScene lowPower={lowPower} active={visible} progress={progress} /> : <StaticLogo />}
    </div>
  );
}
