import type { CSSProperties, ElementType, ReactNode } from "react";

/**
 * Typography transitions, played once by CSS as the text scrolls into view
 * (MotionObserver adds the `in` class).
 *
 * The text appears exactly once in the HTML, so search engines, AI readers and
 * screen readers all get a clean heading. Without JavaScript, or with reduced
 * motion, it is simply shown.
 */
export type TextFx =
  | "rise"    // words slide up out of a mask
  | "flip"    // words flip up in 3D from their baseline
  | "blur"    // words come into focus
  | "letters" // words cascade in with a slight turn
  | "wipe"    // a clip-path wipes the line in from the left
  | "type"    // typed out letter by letter with a caret
  | "skew"    // words sweep in from the left with a skew
  | "track";  // wide letter-spacing tightens into place

const stagger: Record<TextFx, number> = { rise: 0.08, flip: 0.09, blur: 0.07, letters: 0.06, wipe: 0, type: 0, skew: 0.07, track: 0 };
const css = (v: Record<string, string | number>) => v as CSSProperties;

/** immediate: play on first paint instead of waiting for the observer (page titles). */
export function AnimatedText({ text, fx = "rise", as: Tag = "span", className = "", delay = 0, immediate = false }: {
  text: string; fx?: TextFx; as?: ElementType; className?: string; delay?: number; immediate?: boolean;
}) {
  const whole = fx === "wipe" || fx === "type" || fx === "track";
  const words = text.split(" ");
  return (
    <Tag className={`fx fx-${fx} ${immediate ? "in fx-now " : ""}${className}`} style={css({ "--d": `${delay}s` })}>
      {whole ? (
        <span className="fx-w" style={fx === "type" ? css({ "--n": text.length }) : undefined}>{text}</span>
      ) : words.map((w, i) => {
        const word = <span className="fx-w" style={i ? css({ "--i": `${(i * stagger[fx]).toFixed(2)}s` }) : undefined}>{w}</span>;
        return <span key={i}>{fx === "rise" ? <span className="fx-mask">{word}</span> : word}{i < words.length - 1 && " "}</span>;
      })}
    </Tag>
  );
}

/** Decoder effect for small mono labels: random glyphs settle into the real text. */
export function ScrambleText({ text, className, as: Tag = "span" }: { text: string; className?: string; as?: ElementType }) {
  return <Tag className={className} data-scramble="">{text}</Tag>;
}

/** A marker stroke that sweeps in behind a phrase once it is in view. */
export function HighlightSweep({ children, className = "", color = "bg-white/60", delay = 0.5 }: {
  children: ReactNode; className?: string; color?: string; delay?: number;
}) {
  return (
    <span className={`fx fx-sweep relative inline-block ${className}`} style={css({ "--d": `${delay}s` })}>
      <span aria-hidden className={`fx-w absolute inset-x-[-0.08em] bottom-[0.06em] -z-0 h-[0.38em] origin-left ${color}`} />
      <span className="relative">{children}</span>
    </span>
  );
}
