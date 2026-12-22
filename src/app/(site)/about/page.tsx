import { withBase } from "@/lib/basePath";
import Image from "next/image";
import { PageHeader, SectionHeading } from "@/components/ui/Section";
import { Reveal, ImageReveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { about, company, founder, selectionFactors } from "@/content/company";
import { getContent } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;
export const metadata = pageMetadata({
  title: "About Our Nickel Plating Company in Kolhapur",
  description: "ADD MET Surface Technology is a chemical nickel and special plating service provider for critical and precision metal components, based at MIDC Shiroli, Kolhapur.",
  path: "/about",
});

export default async function AboutPage() {
  const cms = await getContent("about.intro");
  const paragraphs = (cms?.data?.paragraphs as string[] | undefined) ?? about.paragraphs;
  const intro = cms?.body ?? about.intro;
  return (
    <>
      <PageHeader eyebrow="About ADD MET" title="Value-added surface treatment for precision metal components." intro={intro} />
      <section className="py-24">
        <div className="container-x grid gap-14 lg:grid-cols-[1.2fr_1fr]">
          <Reveal immediate className="prose-am text-[17px]">{paragraphs.map((p) => <p key={p.slice(0, 32)}>{p}</p>)}</Reveal>
          <div className="grid gap-4">
            <ImageReveal className="relative aspect-[4/3]"><Image src={withBase("/images/mould-blocks-coated.webp")} alt="Coated mould blocks" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" /></ImageReveal>
            <ImageReveal className="relative aspect-[4/3]"><Image src={withBase("/images/flange-ring-coated.webp")} alt="Coated flange ring" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" /></ImageReveal>
          </div>
        </div>
      </section>
      <section className="border-t border-line bg-white py-24">
        <div className="container-x grid items-center gap-10 md:grid-cols-[300px_1fr] md:gap-16">
          <ImageReveal className="relative aspect-[3/4] w-full max-w-[300px]"><Image src={founder.photo.src} alt={founder.photo.alt} fill sizes="300px" className="object-cover" /></ImageReveal>
          <div>
            <SectionHeading eyebrow="Our Founder" title={founder.name} />
            <Reveal delay={0.2}><p className="mt-3 text-lg font-medium text-steel-600">{founder.qualification}</p></Reveal>
            <Reveal delay={0.35} className="prose-am mt-6 max-w-2xl text-[17px]">{founder.paragraphs.map((p) => <p key={p.slice(0, 32)}>{p}</p>)}</Reveal>
          </div>
        </div>
      </section>
      <section className="bg-navy-900 py-24 text-white">
        <div className="container-x">
          <SectionHeading dark eyebrow="What our coatings deliver" title="Functional properties, added to the surface." />
          <ul className="mt-12 grid gap-px bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {about.coatingProperties.map((p, i) => (
              <li key={p} className="bg-navy-900 p-8"><span className="font-mono text-[12px] text-gold-400">{String(i + 1).padStart(2, "0")}</span><p className="mt-4 text-xl font-semibold">{p}</p></li>
            ))}
          </ul>
        </div>
      </section>
      <section className="py-24">
        <div className="container-x">
          <SectionHeading eyebrow="Selecting a coating" title="Four questions we ask about every component." />
          <ol className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {selectionFactors.map((f) => (
              <li key={f.title} className="border-t-2 border-navy-900 pt-6"><h3 className="text-xl font-semibold text-navy-900">{f.title}</h3><p className="mt-3 text-[15px] leading-relaxed text-ink/70">{f.body}</p></li>
            ))}
          </ol>
          <div className="mt-16 flex flex-col justify-between gap-6 border border-line bg-white p-8 md:flex-row md:items-center">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-steel-600">Registered address</p>
              <p className="mt-2 text-lg font-medium text-navy-900">{company.address.line1}, {company.address.locality}, {company.address.city} – {company.address.postalCode}</p>
              <p className="text-[14px] text-ink/70">GSTIN {company.gstin}</p>
            </div>
            <ButtonLink href="/contact">Contact our team</ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
