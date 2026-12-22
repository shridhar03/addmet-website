import { withBase } from "@/lib/basePath";
import { Suspense } from "react";
import Image from "next/image";
import { BeforeAfter } from "@/components/ui/BeforeAfter";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Hero } from "@/components/hero/Hero";
import { SectionHeading } from "@/components/ui/Section";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal, ImageReveal } from "@/components/motion/Reveal";
import { AnimatedText, ScrambleText } from "@/components/motion/TextFx";
import { CountUp } from "@/components/motion/CountUp";
import { Parallax } from "@/components/motion/Parallax";
import { CatalogCard } from "@/components/shop/CatalogCard";
import { ProcessScroll } from "@/components/hero/ProcessScroll";
import { getCatalogProduct, toCatalog } from "@/content/catalog";
import { about, gallery, selectionFactors } from "@/content/company";
import { getIndustries, getServices } from "@/lib/data/public";
import { faqs } from "@/content/seo";
import { pageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;
export const metadata = pageMetadata({
  title: "Electroless Nickel Plating & Coatings, Kolhapur",
  description:
    "Electroless (chemical) nickel plating, nickel PTFE, nickel carbide and SS passivation at MIDC Shiroli, Kolhapur. Wear and corrosion resistance. Get a quote.",
  path: "/",
});

const faqLd = {
  "@context": "https://schema.org", "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

const beforeAfterPair = getCatalogProduct("mechanical-surface-treatment")!.beforeAfter!;

export default async function HomePage() {
  const [services, industries] = await Promise.all([getServices(), getIndustries()]);
  const catalog = toCatalog(services);

  return (
    <>
      <Hero />
      <Suspense><ProcessScroll /></Suspense>

      {/* 2 — Company introduction */}
      <Suspense>
      <section className="py-24 sm:py-32">
        <div className="container-x grid items-center gap-14 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <div>
            <SectionHeading fx="rise" eyebrowFx="scramble" eyebrow="Who we are" title="Functional surfaces for critical and precision metal components." />
            <Reveal delay={0.1} className="prose-am mt-8 max-w-xl">
              <p>{about.intro}</p>
              <p>{about.paragraphs[0]}</p>
              <p>{about.paragraphs[1]}</p>
            </Reveal>
            <Reveal delay={0.15}>
              <ul className="mt-8 flex flex-wrap gap-2">
                {about.coatingProperties.map((p) => (
                  <li key={p} className="border border-line bg-white px-3 py-1.5 font-mono text-[12px] uppercase tracking-wider text-navy-800">{p}</li>
                ))}
              </ul>
              <ButtonLink href="/about" variant="ghost" className="mt-8">More about ADD MET</ButtonLink>
            </Reveal>
          </div>
          <div className="relative">
            <Parallax amount={50}>
              <ImageReveal className="aspect-[4/5] bg-navy-900">
                <Image src={withBase("/images/mould-cavity-coated.webp")} alt="Coated mould cavity processed by ADD MET" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
              </ImageReveal>
            </Parallax>
            <div className="absolute -bottom-6 -left-6 hidden border border-white/10 bg-navy-900 p-6 text-white shadow-2xl sm:block">
              <ScrambleText as="p" text="Capability" className="font-mono text-[11px] uppercase tracking-[0.18em] text-gold-400" />
              <p className="mt-2 max-w-[220px] text-[15px] leading-snug">Small parts through to large parts — chemical nickel and advanced plating.</p>
            </div>
          </div>
        </div>
      </section>
      </Suspense>

      {/* 3 — Surface technology solutions */}
      <Suspense>
      <section className="relative overflow-hidden bg-navy-900 py-24 text-white sm:py-32">
        <div className="container-x relative">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading dark fx="flip" eyebrowFx="type" eyebrow="Surface technology solutions" title="Eight proven treatments. One precise standard." />
            <ButtonLink href="/surface-treatments" variant="outline-light">All treatments</ButtonLink>
          </div>
          <ul className="mt-14 grid gap-px bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s, i) => (
              <li key={s.slug} className="bg-navy-900">
                <Reveal delay={(i % 3) * 0.06} className="h-full">
                  <Link href={`/surface-treatments/${s.slug}`} className="group relative flex h-full flex-col p-8 transition-colors duration-500 hover:bg-navy-800">
                    <span className="font-mono text-[12px] text-gold-400">{String(i + 1).padStart(2, "0")}</span>
                    <AnimatedText as="h3" fx="wipe" delay={0.15 + (i % 3) * 0.08} text={s.name} className="mt-6 text-xl font-semibold leading-tight" />
                    <p className="mt-3 flex-1 text-[15px] leading-relaxed text-white/60">{s.short}</p>
                    <span className="mt-8 inline-flex items-center gap-1.5 text-[13px] font-semibold text-white/80 group-hover:text-gold-400">
                      Treatment details <ArrowUpRight aria-hidden className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </span>
                    <span aria-hidden className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-gold-400 transition-transform duration-500 group-hover:scale-x-100" />
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>
      </Suspense>

      {/* 4 — Products (enquiry-only catalogue from ADD MET's treatment sheets) */}
      <Suspense>
      <section className="py-24 sm:py-32">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading fx="blur" eyebrowFx="scramble" eyebrow="Our products" title="Coatings you can enquire for today." intro="Open a product for its properties, benefits and applications, then send an enquiry. We quote for your parts." />
            <ButtonLink href="/products" variant="outline-dark">View all products</ButtonLink>
          </div>
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {[...catalog.map((p) => ({ href: p.href, name: p.name, short: p.short, category: p.category.name, image: p.images[0]?.src, imageAlt: p.images[0]?.alt, tags: p.properties }))]
              .slice(0, 6).map((p, i) => (
                <li key={p.href}><Reveal delay={(i % 3) * 0.06} className="h-full"><CatalogCard p={p} /></Reveal></li>
              ))}
          </ul>
        </div>
      </section>
      </Suspense>

      {/* 5 — Industries */}
      <Suspense>
      <section className="bg-mist py-24 sm:py-32">
        <div className="container-x">
          <SectionHeading fx="letters" eyebrowFx="type" eyebrow="Industries we serve" title="Where our coatings work." intro="Industries and machinery sectors named in ADD MET's coating applications." />
          <ul className="mt-12 grid grid-cols-2 gap-px border border-line bg-line md:grid-cols-3 lg:grid-cols-4">
            {industries.map((ind, i) => (
              <li key={ind.slug} className="bg-white">
                <Reveal delay={(i % 4) * 0.04} className="flex h-full items-center justify-between gap-3 p-5 sm:p-6">
                  <AnimatedText fx="blur" delay={(i % 4) * 0.05} text={ind.name} className="text-[15px] font-medium text-navy-900" />
                  <span className="font-mono text-[11px] text-ink/70">{String(i + 1).padStart(2, "0")}</span>
                </Reveal>
              </li>
            ))}
          </ul>
          <ButtonLink href="/industries" variant="ghost" className="mt-8">Industries & applications</ButtonLink>
        </div>
      </section>
      </Suspense>

      {/* 6 — Why choose */}
      <Suspense>
      <section className="py-24 sm:py-32">
        <div className="container-x grid gap-14 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <SectionHeading fx="wipe" eyebrowFx="scramble" eyebrow="Why choose ADD MET" title="Choosing electroless nickel & advanced coatings." intro={about.paragraphs[4]} />
          </div>
          <ol className="grid gap-px bg-line sm:grid-cols-2">
            {selectionFactors.map((f, i) => (
              <li key={f.title} className="bg-paper">
                <Reveal delay={i * 0.06} className="h-full p-7 sm:p-8">
                  <span className="font-mono text-[12px] text-steel-600">{String(i + 1).padStart(2, "0")} / {f.title}</span>
                  <AnimatedText as="h3" fx="rise" delay={0.1 + i * 0.06} text={f.title} className="mt-4 text-2xl font-semibold text-navy-900" />
                  <p className="mt-3 text-[15px] leading-relaxed text-ink/70">{f.body}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>
      </Suspense>

      {/* 7 — Technology: verified process figures */}
      <Suspense>
      <section className="relative overflow-hidden bg-navy-950 py-24 text-white sm:py-32">
        <div className="container-x relative">
          <SectionHeading dark fx="type" eyebrowFx="scramble" eyebrow="Technology & infrastructure" title="Process figures from our treatment specifications." />
          <dl className="mt-14 grid gap-px bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { n: 5, s: " µm", label: "Minimum chemical nickel deposit" },
              { n: 100, p: "10–", s: " µm", label: "Electroless nickel carbide thickness range" },
              { n: 450, s: " °C", label: "ENLUBE operating limit in atmosphere" },
              { n: 750, s: " °C", label: "ENLUBE operating limit in vacuum" },
            ].map((x) => (
              <div key={x.label} className="bg-navy-950 p-8">
                <dt className="sr-only">{x.label}</dt>
                <dd className="font-display text-[clamp(2.5rem,4vw,3.5rem)] font-semibold leading-none [font-stretch:120%]">
                  <span className="metal-text"><CountUp to={x.n} prefix={x.p} suffix={x.s} /></span>
                </dd>
                <p aria-hidden className="mt-4 text-[14px] leading-snug text-white/60">{x.label}</p>
              </div>
            ))}
          </dl>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href="/technology" variant="outline-light">Technology & infrastructure</ButtonLink>
            <ButtonLink href="/quality" variant="outline-light">Quality assurance</ButtonLink>
          </div>
        </div>
      </section>
      </Suspense>

      {/* 8 — Quality */}
      <Suspense>
      <section className="py-24 sm:py-32">
        <div className="container-x grid gap-12 lg:grid-cols-2 lg:items-center">
          <SectionHeading fx="skew" eyebrowFx="type" eyebrow="Quality assurance" title="Uniform, dense, dimensionally precise deposits." intro="Chemical nickel deposits evenly over the entire surface of the part — no excess or shortfall at high points — removing the need for finish grinding in most cases. Our nickel carbide coating is dense and without porosities." />
          <Reveal className="grid grid-cols-2 gap-4">
            {[
              ["Uniform thickness", "Over the entire part surface"],
              ["Dimensional precision", "Very thin deposits, min. 5 µm"],
              ["Dense structure", "Carbide coating without porosities"],
              ["No dimensional change", "Mechanical treatment"],
            ].map(([t, d]) => (
              <div key={t} className="border-l-2 border-gold-400 bg-white p-5 shadow-[0_1px_0_var(--color-line)]">
                <p className="font-semibold text-navy-900">{t}</p>
                <p className="mt-1 text-[14px] text-ink/70">{d}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>
      </Suspense>

      {/* 9 — Featured applications: ADD MET's own photographs */}
      <Suspense>
      <section className="bg-navy-900 py-24 text-white sm:py-32">
        <div className="container-x">
          <SectionHeading dark fx="track" eyebrowFx="scramble" eyebrow="Featured applications" title="Components we have coated." intro="Moulds, bushings, threaded rings, flanges and precision pins, photographed at ADD MET." />
          <div className="mt-12 grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
            <BeforeAfter pair={beforeAfterPair} className="[&_figcaption]:text-white/60" />
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-gold-400">Before &amp; after</p>
              <h3 className="mt-3 text-2xl font-semibold sm:text-3xl">See the difference on a real mould.</h3>
              <p className="mt-4 text-white/70">The same mould cavity before and after treatment at ADD MET: a clean, even, uniform surface. Drag the handle to compare.</p>
            </div>
          </div>
          <ul className="mt-12 grid grid-flow-dense auto-rows-[220px] gap-4 sm:grid-cols-2 lg:auto-rows-[260px] lg:grid-cols-4">
            {gallery.map((g, i) => (
              <li key={g.src} className={`relative ${i === 0 ? "sm:row-span-2" : ""} ${i === 1 || i === 5 ? "lg:col-span-2" : ""} ${i === 7 ? "sm:col-span-2" : ""}`}>
                <ImageReveal className="h-full bg-navy-800">
                  <Image src={g.src} alt={g.alt} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover" />
                </ImageReveal>
              </li>
            ))}
          </ul>
          <ButtonLink href="/applications" variant="outline-light" className="mt-10 bg-navy-900">All applications</ButtonLink>
        </div>
      </section>
      </Suspense>

      {/* 10 — Common questions */}
      <Suspense>
      <section className="py-24 sm:py-32">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, "\\u003c") }} />
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <SectionHeading fx="rise" eyebrow="Common questions" title="Electroless nickel plating and coatings, answered." />
          <dl className="divide-y divide-line border-y border-line">
            {faqs.map((f) => (
              <div key={f.q} className="py-6">
                <dt className="text-lg font-semibold text-navy-900">{f.q}</dt>
                <dd className="mt-2 leading-relaxed text-ink/75">{f.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      </Suspense>
    </>
  );
}
