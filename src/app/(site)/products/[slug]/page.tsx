import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, FileText, Phone } from "lucide-react";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { BeforeAfter, type BeforeAfterPair } from "@/components/ui/BeforeAfter";
import { CatalogCard } from "@/components/shop/CatalogCard";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/motion/Reveal";
import { AnimatedText } from "@/components/motion/TextFx";
import { catalog as builtInCatalog } from "@/content/catalog";
import { getCatalog, getCatalogItem } from "@/lib/data/catalog";
import { company } from "@/content/company";
import { getProduct } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo/metadata";
import { absUrl, siteUrl } from "@/lib/env";
import { treatmentSeo } from "@/content/seo";

export const revalidate = 300;
// Built at deploy time from the catalogue; services added later in the admin panel render on first visit.
export const generateStaticParams = async () => {
  const list = await getCatalog().catch(() => builtInCatalog);
  return list.map((p) => ({ slug: p.slug }));
};

type View = {
  slug: string; name: string; short: string; category: string | null; images: { src: string; alt: string }[];
  properties: string[]; overview: string[]; benefits: string[]; applications: string[];
  specs: { label: string; value: string }[]; treatmentHref: string | null; datasheet: string | null;
  beforeAfter?: BeforeAfterPair;
};

async function load(slug: string): Promise<View | null> {
  const c = await getCatalogItem(slug);
  if (c) {
    return {
      slug: c.slug, name: c.name, short: c.short, category: c.category.name, images: c.images, properties: c.properties,
      overview: c.overview, benefits: c.benefits, applications: c.applications, specs: c.specs,
      treatmentHref: `/surface-treatments/${c.slug}`, datasheet: null, beforeAfter: c.beforeAfter,
    };
  }
  const p = await getProduct(slug).catch(() => null);
  if (!p) return null;
  return {
    slug: p.slug, name: p.name, short: p.short_description ?? "", category: p.category?.name ?? null, images: p.images,
    properties: p.properties, overview: p.description ? p.description.split(/\n{2,}/) : [], benefits: p.benefits, applications: [...p.applications, ...p.industries.filter((i) => !p.applications.includes(i))],
    specs: p.specs, treatmentHref: null, datasheet: p.datasheet,
  };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = await load((await params).slug);
  if (!p) return {};
  const seo = treatmentSeo[p.slug];
  return pageMetadata({
    title: seo?.title ?? p.name,
    description: seo?.description ?? (p.short || `${p.name} from ADD MET Surface Technology, Kolhapur.`),
    keywords: seo?.keywords,
    path: `/products/${p.slug}`,
    // Catalogue products repeat the treatment page, so the treatment page is the one to rank.
    canonicalPath: p.treatmentHref ?? undefined,
    image: p.images[0]?.src,
  });
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await load((await params).slug);
  if (!p) notFound();
  const catalog = await getCatalog();
  const related = catalog.filter((x) => x.slug !== p.slug).slice(0, 3);
  const wa = `https://wa.me/${company.phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hello ADD MET, I would like details about ${p.name}.`)}`;
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.short || undefined,
    image: p.images.map((i) => (i.src.startsWith("http") ? i.src : `${new URL(siteUrl).origin}${i.src}`)), brand: { "@type": "Brand", name: "ADD MET" }, url: absUrl(`/products/${p.slug}`),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <div className="bg-navy-900 pt-[84px]" />
      <section className="py-10 sm:py-14">
        <div className="container-x">
          <nav aria-label="Breadcrumb" className="text-[13px] text-ink/55">
            <Link href="/products" className="hover:text-steel-600">Products</Link> / <span aria-current="page" className="text-ink">{p.name}</span>
          </nav>

          <div className="mt-6 grid gap-10 lg:mt-8 lg:grid-cols-2 lg:gap-14">
            <Reveal>
              {p.beforeAfter ? (
                <div className="grid gap-6">
                  <BeforeAfter pair={p.beforeAfter} />
                  {p.images.length > 1 && <ProductGallery images={p.images} name={p.name} />}
                </div>
              ) : <ProductGallery images={p.images} name={p.name} />}
            </Reveal>
            <div>
              {p.category && <p className="inline-flex rounded-full bg-mist px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-steel-600">{p.category}</p>}
              <AnimatedText as="h1" fx="rise" text={p.name} className="mt-4 text-[clamp(1.8rem,3.6vw,2.75rem)] font-semibold leading-[1.08] text-navy-900" />
              {p.short && <Reveal delay={0.2}><p className="mt-5 text-lg leading-relaxed text-ink/75">{p.short}</p></Reveal>}

              {p.properties.length > 0 && (
                <Reveal delay={0.25}>
                  <ul className="mt-6 flex flex-wrap gap-2">
                    {p.properties.map((x) => <li key={x} className="rounded-full border border-line bg-white px-3 py-1.5 text-[13px] font-medium text-navy-800">{x}</li>)}
                  </ul>
                </Reveal>
              )}

              {p.specs.length > 0 && (
                <Reveal delay={0.3}>
                  <dl className="mt-7 divide-y divide-line border-y border-line">
                    {p.specs.map((s) => (
                      <div key={s.label} className="grid gap-1 py-3 text-[15px] sm:grid-cols-[1fr_1.6fr] sm:gap-4">
                        <dt className="text-ink/60">{s.label}</dt><dd className="font-medium text-navy-900">{s.value}</dd>
                      </div>
                    ))}
                  </dl>
                </Reveal>
              )}

              <Reveal delay={0.35}>
                <div className="mt-7 rounded-[6px] bg-mist p-5">
                  <p className="text-[14px] text-ink/70">Pricing depends on part size, material, quantity and coating thickness. Send an enquiry and we&apos;ll quote for your components.</p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <ButtonLink href="#enquire">Send an enquiry</ButtonLink>
                    <ButtonLink href={wa} variant="outline-dark" target="_blank" rel="noopener">WhatsApp us</ButtonLink>
                  </div>
                  <a href={company.phoneHref} className="mt-4 inline-flex min-h-11 items-center gap-2 text-[14px] font-semibold text-navy-900 hover:text-steel-600">
                    <Phone aria-hidden className="size-4" /> {company.phone}
                  </a>
                </div>
              </Reveal>
              {(p.treatmentHref || p.datasheet) && (
                <div className="mt-5 flex flex-wrap gap-5 text-[14px] font-semibold text-steel-600">
                  {p.treatmentHref && <Link href={p.treatmentHref} className="inline-flex min-h-11 items-center gap-2 hover:text-navy-900"><FileText aria-hidden className="size-4" />Full treatment details</Link>}
                  {p.datasheet && <a href={p.datasheet} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-2 hover:text-navy-900"><FileText aria-hidden className="size-4" />Download datasheet</a>}
                </div>
              )}
            </div>
          </div>

          <div className="mt-16 grid gap-10 lg:mt-20 lg:grid-cols-3 lg:gap-12">
            {p.overview.length > 0 && (
              <Reveal className="lg:col-span-1">
                <h2 className="text-xl font-semibold text-navy-900">Overview</h2>
                <div className="prose-am mt-4">{p.overview.map((x) => <p key={x.slice(0, 40)}>{x}</p>)}</div>
              </Reveal>
            )}
            {p.benefits.length > 0 && (
              <Reveal delay={0.08}>
                <h2 className="text-xl font-semibold text-navy-900">Benefits</h2>
                <ul className="mt-4 grid gap-3">
                  {p.benefits.map((b) => <li key={b} className="flex gap-3 text-[15px] leading-relaxed text-ink/75"><Check aria-hidden className="mt-1 size-4 shrink-0 text-steel-600" />{b}</li>)}
                </ul>
              </Reveal>
            )}
            {p.applications.length > 0 && (
              <Reveal delay={0.16}>
                <h2 className="text-xl font-semibold text-navy-900">Applications</h2>
                <ul className="mt-4 grid gap-2.5">
                  {p.applications.map((a) => <li key={a} className="flex gap-3 text-[15px] text-ink/75"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-gold-500" aria-hidden />{a}</li>)}
                </ul>
              </Reveal>
            )}
          </div>
        </div>
      </section>

      <section id="enquire" className="scroll-mt-24 bg-mist py-16 sm:py-20">
        <div className="container-x grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-14">
          <div>
            <p className="eyebrow text-steel-600">Enquire to buy</p>
            <h2 className="mt-4 text-[clamp(1.6rem,3vw,2.3rem)] font-semibold leading-tight text-navy-900">Get details and a quotation for {p.name}.</h2>
            <p className="mt-4 text-ink/70">Share your part material, dimensions, quantity and any drawings. Our team will reply with details and pricing.</p>
          </div>
          <EnquiryForm type="product" interests={catalog.map((x) => x.name)} defaultInterest={p.name} />
        </div>
      </section>

      {related.length > 0 && (
        <section className="py-16 sm:py-20">
          <div className="container-x">
            <h2 className="text-2xl font-semibold text-navy-900">Other products</h2>
            <ul className="mt-6 grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {related.map((r) => (
                <li key={r.slug}><CatalogCard p={{ href: r.href, name: r.name, short: r.short, category: r.category.name, image: r.images[0]?.src, imageAlt: r.images[0]?.alt, tags: r.properties }} /></li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
