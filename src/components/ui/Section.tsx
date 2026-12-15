import type { ReactNode } from "react";
import { Reveal } from "@/components/motion/Reveal";
import { AnimatedText, ScrambleText, type TextFx } from "@/components/motion/TextFx";
import { LogoBadge3D } from "@/components/brand/LogoBadge3D";

export type EyebrowFx = "scramble" | "type" | "fade";

function Eyebrow({ text, fx, className }: { text: string; fx: EyebrowFx; className: string }) {
  if (fx === "scramble") return <ScrambleText as="p" text={text} className={className} />;
  if (fx === "type") return <AnimatedText as="p" fx="type" text={text} className={className} />;
  return <Reveal><p className={className}>{text}</p></Reveal>;
}

export function SectionHeading({ eyebrow, title, intro, dark = false, align = "left", fx = "rise", eyebrowFx = "scramble" }: {
  eyebrow: string; title: ReactNode; intro?: ReactNode; dark?: boolean; align?: "left" | "center";
  /** Typography transition for the heading (only applied when title is plain text). */
  fx?: TextFx; eyebrowFx?: EyebrowFx;
}) {
  const h2 = `mt-4 text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold leading-[1.08] ${dark ? "text-white" : "text-navy-900"}`;
  return (
    <div className={`max-w-3xl ${align === "center" ? "mx-auto text-center" : ""}`}>
      <Eyebrow text={eyebrow} fx={eyebrowFx} className={`eyebrow ${dark ? "text-gold-400" : "text-steel-600"}`} />
      {typeof title === "string"
        ? <AnimatedText as="h2" fx={fx} text={title} delay={0.15} className={h2} />
        : <Reveal><h2 className={h2}>{title}</h2></Reveal>}
      {intro && (
        <Reveal delay={0.35}>
          <p className={`mt-5 text-[17px] leading-relaxed ${dark ? "text-white/70" : "text-ink/70"}`}>{intro}</p>
        </Reveal>
      )}
    </div>
  );
}

export function PageHeader({ eyebrow, title, intro, children, fx = "rise" }: { eyebrow: string; title: string; intro?: string; children?: ReactNode; fx?: TextFx }) {
  return (
    <header className="relative overflow-hidden bg-navy-900 pb-16 pt-36 text-white sm:pb-20 sm:pt-44">
      <div aria-hidden className="hairline-grid absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div aria-hidden className="absolute -right-40 -top-40 size-[520px] rounded-full bg-steel-600/20 blur-[120px]" />
      <LogoBadge3D className="absolute right-[6%] top-1/2 hidden w-[min(30vw,380px)] -translate-y-1/3 xl:block" />
      <div className="container-x relative">
        <AnimatedText as="p" fx="type" text={eyebrow} className="eyebrow text-gold-400" />
        <AnimatedText as="h1" fx={fx} text={title} delay={0.2} className="mt-5 max-w-4xl text-[clamp(2rem,5.2vw,4rem)] xl:max-w-[58%] font-semibold leading-[1.02]" />
        <Reveal delay={0.45}>
          {intro && <p className="mt-6 max-w-2xl xl:max-w-[52%] text-[17px] leading-relaxed text-white/70">{intro}</p>}
          {children}
        </Reveal>
      </div>
    </header>
  );
}

/** Honest empty state for sections awaiting verified company material. */
export function AwaitingContent({ title, body, dark = false }: { title: string; body: string; dark?: boolean }) {
  return (
    <div className={`rounded-[4px] border border-dashed p-8 sm:p-10 ${dark ? "border-white/20 text-white/70" : "border-ink/20 text-ink/70"}`}>
      <p className={`font-mono text-[11px] uppercase tracking-[0.18em] ${dark ? "text-gold-400" : "text-steel-600"}`}>Awaiting verified information</p>
      <h3 className={`mt-3 text-xl font-semibold ${dark ? "text-white" : "text-navy-900"}`}>{title}</h3>
      <p className="mt-2 max-w-2xl leading-relaxed">{body}</p>
    </div>
  );
}
