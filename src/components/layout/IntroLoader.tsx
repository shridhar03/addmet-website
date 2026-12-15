"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";

/**
 * Brand introduction, shown once per browser session on the home page.
 * The official logo is revealed intact (only opacity/scale/light sweep) —
 * its graphic elements are never animated independently.
 * Skipped entirely for reduced-motion users. Total ≈ 2.9s; page content
 * renders underneath immediately, so nothing is blocked.
 */
export function IntroLoader() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try { seen = sessionStorage.getItem("addmet.intro") === "1"; sessionStorage.setItem("addmet.intro", "1"); } catch {}
    (window as Window & { __addmetIntro?: boolean }).__addmetIntro = !reduce && !seen;
    if (reduce || seen) return;
    setShow(true);
    const t = setTimeout(() => setShow(false), 2900);
    return () => clearTimeout(t);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="intro"
          aria-hidden
          onClick={() => setShow(false)}
          className="fixed inset-0 z-[100] grid place-items-center bg-navy-900"
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="relative">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, filter: "brightness(0.4)" }}
              animate={{ opacity: 1, scale: 1, filter: "brightness(1)" }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
              className="relative overflow-hidden"
            >
              <BrandLogo animate className="h-auto w-[min(78vw,460px)]" />
              <motion.span
                className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent mix-blend-overlay"
                initial={{ x: "0%" }} animate={{ x: "400%" }} transition={{ duration: 1.2, delay: 1.9, ease: "easeInOut" }}
              />
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
