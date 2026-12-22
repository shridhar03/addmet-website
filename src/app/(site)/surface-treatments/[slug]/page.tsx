import Image from "next/image";
import { BeforeAfter } from "@/components/ui/BeforeAfter";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, FileText } from "lucide-react";
import { PageHeader } from "@/components/ui/Section";
import { Reveal, ImageReveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { getDocuments, getIndustries, getService, getServices } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo/metadata";
import { absUrl } from "@/lib/env";
import { serviceArea, treatmentSeo } from "@/content/seo";
import { businessId } from "@/lib/seo/localBusiness";

export const revalidate = 300;

export async function generateStaticParams() {
  return (await getServices()).map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const s = await getService((await params).slug);
  if (!s) return {};
  const seo = treatmentSeo[s.slug];
  return pageMetadata({
    title: seo?.title ?? `${s.name} in Kolhapur`,
    description: seo?.description ?? `${s.short} ${s.name} at MIDC Shiroli, Kolhapur.`,
    keywords: seo?.keywords,
    path: `/surface-treatments/${s.slug}`,
    image: s.images[0]?.src,
  });
}

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <Reveal>
      <h2 className="text-2xl font-semibold text-navy-900">{title}</h2>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {items.map((b) => (
          <li key={b} className="flex gap-3 border border-line bg-white p-4 text-[15px] leading-snug text-ink/80"><Check className="mt-0.5 size-4 shrink-0 text-gold-500" aria-hidden />{b}</li>
        ))}
      </ul>
    </Reveal>
  );
}

export default async function TreatmentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [s, all, industries, docs] = await Promise.all([getService(slug), getServices(), getIndustries(), getDocuments()]);
  if (!s) notFound();
  const related = industries.filter((i) => s.industries.includes(i.slug));
  const relatedDocs = docs.filter((d) => d.title.toLowerCase().includes(s.name.split(" ")[0].toLowerCase()));
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: s.name,
        serviceType: treatmentSeo[s.slug]?.serviceType ?? s.name,
        description: s.short,
        provider: { "@id": businessId },
        areaServed: serviceArea.map((name) => ({ "@type": "City", name })),
        url: absUrl(`/surface-treatments/${s.slug}`),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absUrl("/") },
          { "@type": "ListItem", position: 2, name: "Surface Treatments", item: absUrl("/surface-treatments") },
          { "@type": "ListItem", position: 3, name: s.name, item: absUrl(`/surface-treatments/${s.slug}`) },
        ],
      },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <PageHeader fx="track" eyebrow="Surface treatment" title={s.name} intro={s.short}>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="#quote">Request a Quote</ButtonLink>
          <ButtonLink href="/surface-treatments" variant="outline-light" arrow={false}>All treatments</ButtonLink>
        </div>
      </PageHeader>

      <section className="py-20 sm:py-24">
        <div className="container-x grid gap-14 lg:grid-cols-[1.3fr_1fr]">
          <div className="grid gap-16">
            <Reveal immediate>
              <p className="eyebrow text-steel-600">Overview & process</p>
              <div className="prose-am mt-6 text-[17px]">{s.overview.map((p) => <p key={p.slice(0, 40)}>{p}</p>)}</div>
            </Reveal>
            <Reveal>
              <h2 className="text-2xl font-semibold text-navy-900">Key characteristics</h2>
              <ul className="mt-6 flex flex-wrap gap-2">
                {s.properties.map((p) => <li key={p} className="border border-navy-900 px-3 py-1.5 text-[14px] font-medium text-navy-900">{p}</li>)}
              </ul>
            </Reveal>
            <List title="Benefits" items={s.benefits} />
            <List title="Industrial applications" items={s.applications} />
          </div>

          <aside className="grid content-start gap-6 lg:sticky lg:top-28">
            {s.beforeAfter && <BeforeAfter pair={s.beforeAfter} sizes="(min-width:1024px) 35vw, 100vw" />}
            {s.images.filter((img) => !s.beforeAfter || (img.src !== s.beforeAfter.before && img.src !== s.beforeAfter.after)).map((img) => (
              <ImageReveal key={img.src} className="relative aspect-[4/3] bg-navy-900">
                <Image src={img.src} alt={img.alt} fill sizes="(min-width:1024px) 35vw, 100vw" className="object-cover" />
              </ImageReveal>
            ))}
            {s.specs.length > 0 && (
              <div className="bg-navy-900 p-7 text-white">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-gold-400">Available specifications</h2>
                <dl className="mt-5 divide-y divide-white/10">
                  {s.specs.map((r) => (
                    <div key={r.label} className="grid gap-1 py-3"><dt className="text-[13px] text-white/55">{r.label}</dt><dd className="text-[15px] font-medium">{r.value}</dd></div>
                  ))}
                </dl>
              </div>
            )}
            {related.length > 0 && (
              <div className="border border-line bg-white p-7">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-steel-600">Related industries</h2>
                <ul className="mt-4 flex flex-wrap gap-2">{related.map((i) => <li key={i.slug}><Link href="/industries" className="bg-mist px-3 py-1.5 text-[14px] text-navy-900 hover:bg-line">{i.name}</Link></li>)}</ul>
              </div>
            )}
            <div className="border border-line bg-white p-7">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-steel-600">Technical documents</h2>
              {relatedDocs.length ? (
                <ul className="mt-4 grid gap-2">{relatedDocs.map((d) => <li key={d.id}><a href={d.url} target="_blank" rel="noopener" className="flex items-center gap-2 text-[15px] text-navy-900 hover:text-steel-600"><FileText className="size-4" aria-hidden />{d.title}</a></li>)}</ul>
              ) : (
                <p className="mt-3 text-[14px] text-ink/70">Technical data sheets are available on request. <Link href="/resources" className="underline">Resources</Link></p>
              )}
            </div>
          </aside>
        </div>
      </section>

      <section id="quote" className="scroll-mt-24 bg-mist py-20 sm:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <p className="eyebrow text-steel-600">Request a quote</p>
            <h2 className="mt-4 text-3xl font-semibold text-navy-900">Quote for {s.name}</h2>
            <p className="mt-4 text-ink/70">Share the component material, dimensions, quantity and the performance you need. Attach a drawing if you have one.</p>
          </div>
          <EnquiryForm type="quote" interests={all.map((x) => x.name)} defaultInterest={s.name} />
        </div>
      </section>
    </>
  );
}
