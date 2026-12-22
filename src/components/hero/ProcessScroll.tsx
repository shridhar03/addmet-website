"use client";
import { basePath, withBase } from "@/lib/basePath";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { onFirstInteraction } from "@/lib/firstInteraction";

/**
 * Scroll-driven sequence of the Electroless Nickel Silicon Dioxide coating
 * process. The section pins while you scroll; scroll position scrubs through
 * 48 frames (cross-faded for smoothness) and ends on ADD MET's own photo of
 * the finished coated mould cavity.
 */
const FRAMES = 48;
const frameSrc = (i: number) => `${basePath}/process/f${String(i).padStart(2, "0")}.webp`;
const FINAL = withBase("/images/en-sio2-mould-cavity.webp");

const STEPS = [
  { k: "01", t: "The component", d: "A steel mould cavity arrives for treatment. Every surface, including the deep curved cavity, needs the same protection." },
  { k: "02", t: "Surface preparation", d: "The part is cleaned so the deposit bonds directly to the base metal over its entire surface." },
  { k: "03", t: "Auto-catalytic deposition", d: "In the bath, nickel deposits chemically with silicon dioxide co-deposited in it, building a uniform, accurately deposited layer." },
  { k: "04", t: "Finished surface", d: "A hard, self-lubricating, non-stick coating with excellent mould release, high thermal stability and corrosion resistance." },
];

export function ProcessScroll() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const images = useRef<(HTMLImageElement | null)[]>([]);
  const [step, setStep] = useState(0);
  const [reduce, setReduce] = useState(false);
  const [finalOpacity, setFinalOpacity] = useState(0);

  useEffect(() => { setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);

  useEffect(() => {
    if (reduce || !section.current || !canvas.current) return;
    const el = section.current;
    const cv = canvas.current;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    let loaded = false;
    let near = false, moved = false;
    // Phones fetch every second frame; the cross-fade hides the gaps and halves the download.
    const every = window.innerWidth < 768 ? 2 : 1;
    let target = 0, current = 0, raf = 0, lastDrawn = -1;

    const load = () => {
      if (loaded || !near || !moved) return;
      loaded = true;
      for (let i = 0; i < FRAMES; i += every) {
        const img = new window.Image();
        img.decoding = "async";
        img.src = frameSrc(i);
        img.onload = () => { if (i === 0 || Math.abs(current - i) <= every) { lastDrawn = -1; kick(); } };
        images.current[i] = img;
      }
    };
    // Fetch frames once the visitor starts moving towards the section, and only animate while it is close.
    const io = new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      load();
      kick();
    }, { rootMargin: "120% 0px" });
    const stopWaiting = onFirstInteraction(() => { moved = true; load(); });

    const nearest = (i: number) => {
      for (let d = 0; d < FRAMES; d++) {
        const a = images.current[i - d], b = images.current[i + d];
        if (a?.complete && a.naturalWidth) return a;
        if (b?.complete && b.naturalWidth) return b;
      }
      return null;
    };
    const draw = (pos: number) => {
      const i = Math.floor(pos / every) * every, f = (pos - i) / every;
      const a = nearest(i), b = images.current[i + every];
      if (!a) return;
      if (cv.width !== a.naturalWidth) { cv.width = a.naturalWidth; cv.height = a.naturalHeight; }
      ctx.globalAlpha = 1;
      ctx.drawImage(a, 0, 0, cv.width, cv.height);
      if (f > 0.01 && b?.complete && b.naturalWidth) { ctx.globalAlpha = f; ctx.drawImage(b, 0, 0, cv.width, cv.height); }
    };
    const onScroll = () => {
      const r = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / total));
      // 0–0.78 scrubs the frames, the rest cross-fades to the real finished photo
      target = Math.min(1, p / 0.78) * (FRAMES - 1);
      setFinalOpacity(Math.min(1, Math.max(0, (p - 0.74) / 0.16)));
      setStep(Math.min(STEPS.length - 1, Math.floor(p * STEPS.length * 0.999)));
      kick();
    };
    // The loop sleeps once the frame has caught up with the scroll position.
    const tick = () => {
      raf = 0;
      current += (target - current) * 0.14; // eased catch-up = smooth scrubbing
      if (Math.abs(target - current) < 0.002) current = target;
      if (Math.abs(current - lastDrawn) > 0.001) { draw(current); lastDrawn = current; }
      if (near && current !== target) raf = requestAnimationFrame(tick);
    };
    function kick() { if (near && !raf) raf = requestAnimationFrame(tick); }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    io.observe(el);
    return () => { io.disconnect(); stopWaiting(); cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, [reduce]);

  const media = (
    <div className="relative aspect-[768/948] w-full overflow-hidden rounded-[4px] bg-navy-950 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)] ring-1 ring-white/10">
      {!reduce && <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full object-cover" />}
      <Image
        src={FINAL} alt="Mould cavity finished with ADD MET's electroless nickel silicon dioxide coating" fill sizes="(min-width:1024px) 36vw, 80vw"
        className="object-cover" style={{ opacity: reduce ? 1 : finalOpacity }}
      />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy-950/60 via-transparent to-transparent" />
      <p aria-hidden className="absolute bottom-3 left-4 font-mono text-[10px] uppercase tracking-[0.2em] text-white/70">
        {reduce || finalOpacity > 0.5 ? "Finished part · ADD MET" : "Process visualisation"}
      </p>
    </div>
  );

  if (reduce) {
    return (
      <section aria-labelledby="process-title" className="bg-navy-950 py-20 text-white">
        <div className="container-x grid items-center gap-10 lg:grid-cols-2">
          <div className="mx-auto w-full max-w-sm">{media}</div>
          <Steps active={-1} />
        </div>
      </section>
    );
  }

  return (
    <section id="process" ref={section} aria-labelledby="process-title" className="relative h-[420vh] bg-navy-950 text-white">
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden">
        <div className="container-x relative grid w-full items-center gap-6 pt-16 md:grid-cols-[1.05fr_1fr] md:gap-12 md:pt-0 lg:gap-20">
          <div className="order-2 md:order-1">
            <Steps active={step} />
          </div>
          <div className="order-1 mx-auto w-[min(62vw,40svh)] md:order-2 md:w-full md:max-w-[440px]">{media}</div>
        </div>
        {/* progress rail */}
        <div aria-hidden className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-2">
          {STEPS.map((s, i) => <span key={s.k} className={`h-1 rounded-full transition-all duration-500 ${i === step ? "w-8 bg-gold-400" : "w-3 bg-white/25"}`} />)}
        </div>
      </div>
    </section>
  );
}

function Steps({ active }: { active: number }) {
  return (
    <div>
      <p className="eyebrow text-gold-400">Coating process</p>
      <h2 id="process-title" className="mt-3 text-[clamp(1.5rem,3vw,2.6rem)] font-semibold leading-[1.08]">
        Electroless Nickel Silicon Dioxide Coating
      </h2>
      <ol className="mt-5 grid gap-1 md:mt-8 md:gap-2">
        {STEPS.map((s, i) => {
          const on = active === -1 || i === active;
          return (
            <li
              key={s.k}
              aria-current={i === active ? "step" : undefined}
              className={`border-l-2 pl-4 transition-all duration-500 md:pl-5 ${on ? "border-gold-400 opacity-100" : "border-white/15 opacity-65"} ${active !== -1 && !on ? "max-md:hidden" : ""}`}
            >
              <p className="flex items-baseline gap-3 py-1.5">
                <span className="font-mono text-[11px] text-gold-400">{s.k}</span>
                <span className="text-[17px] font-semibold md:text-xl">{s.t}</span>
              </p>
              {/* Collapsed rows are 0fr: the padding lives inside the clipped box so nothing peeks out */}
              <div
                aria-hidden={!on}
                className={`grid transition-[grid-template-rows,opacity,visibility] duration-500 ease-out ${on ? "visible grid-rows-[1fr] opacity-100" : "invisible grid-rows-[0fr] opacity-0"}`}
              >
                <div className="min-h-0 overflow-hidden">
                  <p className="pb-2 pt-1 text-[14px] leading-relaxed text-white/70 md:text-[15px]">{s.d}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
