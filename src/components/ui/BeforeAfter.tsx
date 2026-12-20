"use client";
import Image from "next/image";
import { useId, useState } from "react";

/** illustration: the "before" image is a computer-made impression, not a real photo of the part. */
export type BeforeAfterPair = { before: string; after: string; alt: string; caption?: string; illustration?: boolean };

/**
 * Drag (or use the arrow keys on) the handle to compare a component before and after treatment.
 * The slider is a real range input, so it works with keyboard, touch and screen readers.
 */
export function BeforeAfter({ pair, sizes = "(min-width:1024px) 45vw, 100vw", className = "" }: { pair: BeforeAfterPair; sizes?: string; className?: string }) {
  const [pos, setPos] = useState(50);
  const id = useId();
  return (
    <figure className={className}>
      <div className="relative aspect-square select-none overflow-hidden bg-navy-900 sm:aspect-[4/3]">
        <Image src={pair.after} alt={`${pair.alt}, after treatment`} fill sizes={sizes} className="object-cover" />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <Image src={pair.before} alt={`${pair.alt}, before treatment${pair.illustration ? " (illustration)" : ""}`} fill sizes={sizes} className="object-cover" />
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 bg-gold-400 shadow-[0_0_0_1px_rgba(0,0,0,0.25)]" style={{ left: `${pos}%` }}>
          <span className="absolute left-1/2 top-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-gold-400 bg-navy-900/90 text-[13px] font-bold text-gold-400">⇆</span>
        </div>
        <span aria-hidden className="pointer-events-none absolute left-3 top-3 rounded-full bg-navy-900/85 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-white">Before{pair.illustration ? " · Illustration" : ""}</span>
        <span aria-hidden className="pointer-events-none absolute right-3 top-3 rounded-full bg-gold-400 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-navy-900">After</span>
        <label htmlFor={id} className="sr-only">Compare before and after treatment</label>
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
      <figcaption className="mt-3 text-[13px] text-ink/60">{pair.caption ?? (pair.illustration
          ? "Illustration: the “before” image is a computer-made impression of the untreated part, not a photograph. Drag the handle to compare."
          : "Drag the handle to compare before and after treatment.")}</figcaption>
    </figure>
  );
}
