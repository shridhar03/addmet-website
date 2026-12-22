import type { CSSProperties, ReactNode } from "react";

/**
 * Fades and lifts its content in when it scrolls into view (see MotionObserver).
 * immediate: for content on the first screen. It slides in without fading, so it is readable from the first frame.
 */
export function Reveal({ children, className = "", delay = 0, immediate = false }: { children: ReactNode; className?: string; delay?: number; immediate?: boolean }) {
  return <div className={`${immediate ? "hero-rise" : "fx fx-reveal"} ${className}`} style={delay ? ({ "--d": `${delay}s` } as CSSProperties) : undefined}>{children}</div>;
}

/** Image reveal: a navy shutter wipes off the image as it enters the viewport. */
export function ImageReveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`fx fx-image relative overflow-hidden ${className}`}>
      <div className="h-full w-full">{children}</div>
    </div>
  );
}
