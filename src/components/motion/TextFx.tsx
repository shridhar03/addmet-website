"use client";
import { motion, useInView, useReducedMotion, type Variants } from "framer-motion";
import { useEffect, useRef, useState, type ElementType, type ReactNode } from "react";

/**
 * Typography transitions. Each effect splits a plain string into words or
 * letters and animates them once as they scroll into view.
 *
 * Accessibility: the full text is always present for screen readers
 * (sr-only), the animated pieces are aria-hidden, and reduced-motion users
 * get the plain text with no animation.
 */

export type TextFx =
  | "rise"    // words slide up out of a mask
  | "flip"    // words flip up in 3D from their baseline
  | "blur"    // words come into focus
  | "letters" // letters cascade in one by one
  | "wipe"    // a clip-path wipes the line in from the left
  | "type"    // typed out letter by letter with a caret
  | "skew"    // words sweep in from the left with a skew
  | "track";  // wide letter-spacing tightens into place

const EASE = [0.16, 1, 0.3, 1] as const;
const VIEWPORT = { once: true, margin: "-60px" } as const;

const piece: Record<Exclude<TextFx, "wipe" | "track">, Variants> = {
  rise: { hidden: { y: "110%" }, show: { y: "0%", transition: { duration: 1, ease: EASE } } },
  flip: {
    hidden: { rotateX: -95, opacity: 0 },
    show: { rotateX: 0, opacity: 1, transition: { duration: 0.9, ease: EASE } },
  },
  blur: {
    hidden: { opacity: 0, filter: "blur(12px)", y: 6 },
    show: { opacity: 1, filter: "blur(0px)", y: 0, transition: { duration: 0.9, ease: EASE } },
  },
  letters: {
    hidden: { opacity: 0, y: "0.45em", rotate: 8 },
    show: { opacity: 1, y: "0em", rotate: 0, transition: { duration: 0.6, ease: EASE } },
  },
  type: { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.01 } } },
  skew: {
    hidden: { opacity: 0, x: -36, skewX: 18 },
    show: { opacity: 1, x: 0, skewX: 0, transition: { duration: 0.85, ease: EASE } },
  },
};

const defaultStagger: Record<TextFx, number> = {
  rise: 0.08, flip: 0.09, blur: 0.07, letters: 0.022, wipe: 0, type: 0.03, skew: 0.07, track: 0,
};

export function AnimatedText({
  text, fx = "rise", as: Tag = "span", className, delay = 0, stagger,
}: {
  text: string; fx?: TextFx; as?: ElementType; className?: string; delay?: number; stagger?: number;
}) {
  const reduce = useReducedMotion();
  if (reduce) return <Tag className={className}>{text}</Tag>;

  const words = text.split(" ");
  const container: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: stagger ?? defaultStagger[fx], delayChildren: delay } },
  };
  const common = { "aria-hidden": true, initial: "hidden", whileInView: "show", viewport: VIEWPORT } as const;

  let visual: ReactNode;
  if (fx === "wipe") {
    visual = (
      <motion.span
        {...common}
        className="inline-block"
        variants={{
          hidden: { clipPath: "inset(0 100% 0 0)" },
          show: { clipPath: "inset(0 0% 0 0)", transition: { duration: 1.2, delay, ease: [0.76, 0, 0.24, 1] } },
        }}
      >
        {text}
      </motion.span>
    );
  } else if (fx === "track") {
    visual = (
      <motion.span
        {...common}
        className="inline-block"
        variants={{
          hidden: { opacity: 0, letterSpacing: "0.35em", filter: "blur(6px)" },
          show: { opacity: 1, letterSpacing: "0em", filter: "blur(0px)", transition: { duration: 1.4, delay, ease: EASE } },
        }}
      >
        {text}
      </motion.span>
    );
  } else if (fx === "letters" || fx === "type") {
    visual = (
      <motion.span {...common} variants={container}>
        {words.map((w, wi) => (
          <span key={wi} className="inline-block whitespace-nowrap">
            {Array.from(w).map((ch, ci) => (
              <motion.span key={ci} variants={piece[fx]} className="inline-block">{ch}</motion.span>
            ))}
            {wi < words.length - 1 && <motion.span variants={piece[fx]} className="inline-block">&nbsp;</motion.span>}
          </span>
        ))}
        {fx === "type" && <span className="type-caret" />}
      </motion.span>
    );
  } else {
    const masked = fx === "rise";
    visual = (
      <motion.span {...common} variants={container} style={fx === "flip" ? { perspective: 600 } : undefined}>
        {words.map((w, wi) => (
          <span key={wi}>
            <span className={masked ? "-mb-[0.12em] inline-block overflow-hidden pb-[0.12em] align-bottom" : "inline-block"}>
              <motion.span
                variants={piece[fx]}
                className="inline-block"
                style={fx === "flip" ? { transformOrigin: "50% 100%" } : undefined}
              >
                {w}
              </motion.span>
            </span>
            {wi < words.length - 1 && " "}
          </span>
        ))}
      </motion.span>
    );
  }

  return (
    <Tag className={className}>
      <span className="sr-only">{text}</span>
      {visual}
    </Tag>
  );
}

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·#";

/** Decoder effect for small mono labels: random glyphs settle into the real text. */
export function ScrambleText({ text, className, as: Tag = "span", duration = 900 }: {
  text: string; className?: string; as?: ElementType; duration?: number;
}) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, VIEWPORT);
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(text);

  useEffect(() => {
    if (!inView || reduce) return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const settled = Math.floor(p * text.length);
      setShown(
        Array.from(text)
          .map((ch, i) => (i < settled || ch === " " ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join(""),
      );
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduce, text, duration]);

  return (
    <Tag ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>{shown}</span>
    </Tag>
  );
}

/** A marker stroke that sweeps in behind a phrase once it is in view. */
export function HighlightSweep({ children, className = "", color = "bg-white/60", delay = 0.5 }: {
  children: ReactNode; className?: string; color?: string; delay?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <span className={`relative inline-block ${className}`}>
      <motion.span
        aria-hidden
        className={`absolute inset-x-[-0.08em] bottom-[0.06em] -z-0 h-[0.38em] origin-left ${color}`}
        initial={reduce ? false : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={VIEWPORT}
        transition={{ duration: 0.9, delay, ease: [0.76, 0, 0.24, 1] }}
      />
      <span className="relative">{children}</span>
    </span>
  );
}
