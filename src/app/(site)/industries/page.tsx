import Link from "next/link";
import { PageHeader } from "@/components/ui/Section";
import { Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { getIndustries, getServices } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;
export const metadata = pageMetadata({
  title: "Industries We Serve | Coatings in Kolhapur",
  description: "Kolhapur surface coatings for oil & gas, automotive, injection moulding, food & pharmaceutical, packaging, electronics, aerospace & defence, textile and machinery.",
  path: "/industries",
});

export default async function IndustriesPage() {
  const [industries, services] = await Promise.all([getIndustries(), getServices()]);
  return (
    <>
      <PageHeader fx="blur" eyebrow="Industries" title="Surface technology across the machinery industry." intro="These are the sectors named in ADD MET's coating applications, with the treatments documented for each." />
      <section className="py-20 sm:py-24">
        <ul className="container-x grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {industries.map((ind, i) => {
            const linked = services.filter((s) => s.industries.includes(ind.slug));
            return (
              <li key={ind.slug} id={ind.slug} className="scroll-mt-28 bg-white">
                <Reveal immediate={i < 3} delay={(i % 3) * 0.05} className="flex h-full flex-col p-7">
                  <span className="font-mono text-[12px] text-steel-600">{String(i + 1).padStart(2, "0")}</span>
                  <h2 className="mt-3 text-xl font-semibold text-navy-900">{ind.name}</h2>
                  {ind.description && <p className="mt-2 text-[15px] text-ink/70">{ind.description}</p>}
                  {linked.length > 0 && (
                    <ul className="mt-5 grid gap-1.5">
                      {linked.map((s) => <li key={s.slug}><Link href={`/surface-treatments/${s.slug}`} className="text-[14px] text-steel-600 hover:text-navy-900">→ {s.name}</Link></li>)}
                    </ul>
                  )}
                </Reveal>
              </li>
            );
          })}
        </ul>
        <div className="container-x mt-12"><ButtonLink href="/request-quote">Discuss your application</ButtonLink></div>
      </section>
    </>
  );
}
