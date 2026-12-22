import type { CSSProperties } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { HeroVisual } from "./HeroVisual";
import { HeroMotion } from "./HeroMotion";

const at = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

/** Rendered on the server; the entrance is plain CSS so the headline shows on first paint. */
export function Hero() {
  const lines = ["Advancing", "the future of", "surface technology"];
  return (
    <section id="hero" aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-navy-900 text-white md:min-h-[100svh]">
      {/* gold horizon motion, behind the 3D logo */}
      <HeroMotion className="absolute inset-0 -z-20 h-full w-full" />
      {/* scrim keeps the headline legible where the 3D logo passes behind it */}
      <div aria-hidden className="absolute inset-y-0 left-0 -z-[5] hidden w-[62%] bg-gradient-to-r from-navy-900/90 via-navy-900/50 to-transparent md:block xl:w-[50%]" />

      <div className="container-x flex flex-col pb-44 pt-28 md:min-h-[100svh] md:justify-center md:pb-24 md:pt-32">
        {/* 3D logo: a block above the text on phones, a full-bleed layer behind it from tablet up */}
        <div className="relative -mx-5 h-[30svh] min-h-[200px] sm:-mx-8 md:absolute md:inset-0 md:-z-10 md:mx-0 md:h-auto">
          <HeroVisual />
        </div>

        <p className="eyebrow mt-4 text-gold-400 md:mt-0">Electroless nickel plating · Kolhapur</p>
        <h1 id="hero-title" className="mt-5 max-w-[15ch] text-[clamp(2.3rem,6vw,5.25rem)] font-bold uppercase leading-[0.95] tracking-[-0.03em] md:mt-6">
          {lines.map((l, i) => (
            <span key={l} className="block overflow-hidden pb-[0.06em]">
              <span className={`hero-line block ${i === 2 ? "metal-text" : ""}`} style={at(i * 0.07)}>{l}</span>{" "}
            </span>
          ))}
        </h1>
        <p className="hero-rise mt-6 max-w-xl text-[16px] leading-relaxed text-white/75 sm:text-lg md:mt-8" style={at(0.1)}>
          Engineering precision, performance, and protection through advanced surface technology solutions.
        </p>
        <div className="hero-rise mt-8 flex flex-wrap gap-3 md:mt-10" style={at(0.16)}>
          <ButtonLink href="/products">Explore Our Products</ButtonLink>
          <ButtonLink href="/contact" variant="outline-light" className="bg-navy-900">Contact Our Team</ButtonLink>
        </div>
      </div>

      <div aria-hidden className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-white/40 md:flex">
        Scroll
        <span className="block h-10 w-px animate-pulse bg-gradient-to-b from-gold-400 to-transparent" />
      </div>
    </section>
  );
}
