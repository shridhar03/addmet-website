"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { onFirstInteraction } from "@/lib/firstInteraction";

const LogoScene = dynamic(() => import("./LogoScene"), { ssr: false, loading: () => <StaticLogo /> });

/** Vector logo: shown first, and kept on phones, without WebGL, for reduced motion or data saver. */
function StaticLogo({ animate = false }: { animate?: boolean }) {
  return (
    <div className="grid h-full w-full place-items-center md:justify-end md:pr-[8%]">
      <div className="w-[min(86vw,420px)] md:w-[min(34vw,520px)] [transform:perspective(900px)_rotateY(-14deg)_rotateX(4deg)] drop-shadow-[0_30px_40px_rgba(0,0,0,0.45)]">
        <BrandLogo animate={animate} className="h-auto w-full" />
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

/**
 * The 3D logo needs a large 3D library, so it is fetched on the visitor's first
 * move (pointer, touch, scroll or key) and never delays reading the page.
 */
export function HeroVisual() {
  const ref = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [mode, setMode] = useState<"static" | "3d">("static");
  const [lowPower, setLowPower] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    // Phones keep the vector logo: the 3D scene would cost seconds of processor time there.
    if (reduce || conn?.saveData || window.innerWidth < 768) return;
    return onFirstInteraction(() => {
      if (!canUseWebGL()) return;
      setLowPower((navigator.hardwareConcurrency || 4) <= 4);
      setMode("3d");
    });
  }, []);

  // Scroll progress of the hero (0 at top, 1 when it has scrolled away) drives the 3D logo's flight.
  useEffect(() => {
    if (mode !== "3d") return;
    const on = () => {
      const h = document.getElementById("hero")?.offsetHeight || window.innerHeight;
      progress.current = Math.min(1, Math.max(0, window.scrollY / (h * 0.9)));
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [mode]);

  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.01 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="h-full w-full">
      {mode === "3d" ? <LogoScene lowPower={lowPower} active={visible} progress={progress} /> : <StaticLogo animate />}
    </div>
  );
}
