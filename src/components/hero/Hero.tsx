"use client";
import { useEffect, useRef } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { HeroVisual } from "./HeroVisual";
import { HeroMotion } from "./HeroMotion";

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const progress = useRef(0);

  // Scroll progress of the hero (0 at top, 1 when it has scrolled away) drives the 3D logo's flight.
  useEffect(() => {
    const on = () => {
      const h = root.current?.offsetHeight || window.innerHeight;
      progress.current = Math.min(1, Math.max(0, window.scrollY / (h * 0.9)));
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  // GSAP text-mask reveal for the headline lines
  useEffect(() => {
    if (!root.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let ctx: { revert: () => void } | undefined;
    (async () => {
      const { gsap } = await import("gsap");
      if (!root.current) return;
      const introPlaying = Boolean((window as Window & { __addmetIntro?: boolean }).__addmetIntro);
      ctx = gsap.context(() => {
        const tl = gsap.timeline({ defaults: { ease: "expo.out" }, delay: introPlaying ? 2.7 : 0.2 });
        tl.from("[data-line] > span", { yPercent: 110, duration: 1.3, stagger: 0.09 })
          .from("[data-fade]", { opacity: 0, y: 18, duration: 1, stagger: 0.08 }, "-=0.9")
          // The intro paragraph is the page's largest text (its LCP element): it slides in
          // without fading, so the browser counts it as painted straight away.
          .from("[data-rise]", { y: 18, duration: 1 }, "<")
          .from("[data-visual]", { opacity: 0, duration: 1.6 }, "-=1.2"); // opacity only: scaling would make R3F measure a shrunken canvas
      }, root);
    })();
    return () => ctx?.revert();
  }, []);

  const lines = ["Advancing", "the future of", "surface technology"];
  return (
    <section ref={root} aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-navy-900 text-white md:min-h-[100svh]">
      {/* gold horizon motion, behind the 3D logo */}
      <HeroMotion className="absolute inset-0 -z-20 h-full w-full" />
      {/* scrim keeps the headline legible where the 3D logo passes behind it */}
      <div aria-hidden className="absolute inset-y-0 left-0 -z-[5] hidden w-[62%] bg-gradient-to-r from-navy-900/90 via-navy-900/50 to-transparent md:block xl:w-[50%]" />

      <div className="container-x flex flex-col pb-44 pt-28 md:min-h-[100svh] md:justify-center md:pb-24 md:pt-32">
        {/* 3D logo: a block above the text on phones, a full-bleed layer behind it from tablet up */}
        <div data-visual className="relative -mx-5 h-[30svh] min-h-[200px] sm:-mx-8 md:absolute md:inset-0 md:-z-10 md:mx-0 md:h-auto">
          <HeroVisual progress={progress} />
        </div>

        <p data-fade className="eyebrow mt-4 text-gold-400 md:mt-0">Kolhapur · Maharashtra · India</p>
        <h1 id="hero-title" className="mt-5 max-w-[15ch] text-[clamp(2.3rem,6vw,5.25rem)] font-bold uppercase leading-[0.95] tracking-[-0.03em] md:mt-6">
          {lines.map((l, i) => (
            <span key={l} data-line className="block overflow-hidden pb-[0.06em]">
              <span className={`block ${i === 2 ? "metal-text" : ""}`}>{l}</span>
            </span>
          ))}
        </h1>
        <p data-rise className="mt-6 max-w-xl text-[16px] leading-relaxed text-white/75 sm:text-lg md:mt-8">
          Engineering precision, performance, and protection through advanced surface technology solutions.
        </p>
        <div data-fade className="mt-8 flex flex-wrap gap-3 md:mt-10">
          <ButtonLink href="/products">Explore Our Products</ButtonLink>
          <ButtonLink href="/contact" variant="outline-light">Contact Our Team</ButtonLink>
        </div>
      </div>

      <div data-fade aria-hidden className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-white/40 md:flex">
        Scroll
        <span className="block h-10 w-px animate-pulse bg-gradient-to-b from-gold-400 to-transparent" />
      </div>
    </section>
  );
}
