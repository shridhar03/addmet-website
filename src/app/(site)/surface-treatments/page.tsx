import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageHeader } from "@/components/ui/Section";
import { Reveal } from "@/components/motion/Reveal";
import { getServices } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;
export const metadata = pageMetadata({
  title: "Surface Treatment & Coating Services in Kolhapur",
  description: "Electroless nickel, nickel PTFE, black nickel, ENLUBE, nickel carbide, nickel silicon dioxide, SS passivation and mechanical treatment at MIDC Shiroli, Kolhapur.",
  path: "/surface-treatments",
});

export default async function TreatmentsPage() {
  const services = await getServices();
  return (
    <>
      <PageHeader fx="flip" eyebrow="Surface treatments" title="Coatings engineered for wear, corrosion and friction." intro="Each treatment below is described from ADD MET's own process sheets. Select one for its properties, benefits, applications and specifications." />
      <section className="py-20 sm:py-24">
        <ul className="container-x grid gap-6">
          {services.map((s, i) => (
            <li key={s.slug}>
              <Reveal immediate={i === 0}>
                <Link href={`/surface-treatments/${s.slug}`} className="group grid overflow-hidden border border-line bg-white transition-shadow duration-500 hover:shadow-[0_24px_48px_-28px_rgba(7,20,38,0.45)] md:grid-cols-[280px_1fr]">
                  <div className="relative aspect-[16/10] bg-navy-900 md:aspect-auto">
                    {s.images[0] && <Image src={s.images[0].src} alt={s.images[0].alt} fill sizes="(min-width:768px) 280px, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />}
                  </div>
                  <div className="flex flex-col p-7 sm:p-9">
                    <span className="font-mono text-[12px] text-steel-600">{String(i + 1).padStart(2, "0")}</span>
                    <h2 className="mt-3 text-2xl font-semibold text-navy-900">{s.name}</h2>
                    <p className="mt-3 max-w-2xl text-ink/70">{s.short}</p>
                    <ul className="mt-5 flex flex-wrap gap-2">
                      {s.properties.slice(0, 4).map((p) => <li key={p} className="bg-mist px-2.5 py-1 font-mono text-[11px] uppercase tracking-wide text-navy-800">{p}</li>)}
                    </ul>
                    <span className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-semibold text-steel-600 group-hover:text-navy-900">View treatment <ArrowUpRight className="size-4" aria-hidden /></span>
                  </div>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
