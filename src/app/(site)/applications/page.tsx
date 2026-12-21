import Image from "next/image";
import Link from "next/link";
import { PageHeader } from "@/components/ui/Section";
import { Reveal, ImageReveal } from "@/components/motion/Reveal";
import { gallery } from "@/content/company";
import { getGallery, getServices } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;
export const metadata = pageMetadata({
  title: "Coating Applications: Moulds, Bores, Machine Parts",
  description: "Where ADD MET coatings are applied: moulds, cylinder bores, pistons, textile machinery, gauge blocks, castings, stainless steel components and more.",
  path: "/applications",
});

export default async function ApplicationsPage() {
  const [services, cmsGallery] = await Promise.all([getServices(), getGallery()]);
  const photos = [...gallery.map((g) => ({ src: g.src, alt: g.alt, caption: null as string | null })), ...cmsGallery];
  return (
    <>
      <PageHeader fx="blur" eyebrow="Applications" title="From mould cavities to cylinder bores." intro="Applications documented for each ADD MET treatment, and components photographed at our facility." />
      <section className="py-20 sm:py-24">
        <div className="container-x grid gap-px bg-line md:grid-cols-2">
          {services.filter((s) => s.applications.length).map((s) => (
            <Reveal key={s.slug} className="bg-paper p-8">
              <h2 className="text-xl font-semibold text-navy-900"><Link href={`/surface-treatments/${s.slug}`} className="hover:text-steel-600">{s.name}</Link></h2>
              <ul className="mt-4 grid gap-2">{s.applications.map((a) => <li key={a} className="flex gap-3 text-[15px] text-ink/75"><span className="mt-2 size-1.5 shrink-0 bg-gold-500" aria-hidden />{a}</li>)}</ul>
            </Reveal>
          ))}
        </div>
      </section>
      <section className="bg-navy-900 py-20 text-white sm:py-24">
        <div className="container-x">
          <h2 className="text-3xl font-semibold">Gallery</h2>
          <ul className="mt-10 columns-1 gap-4 sm:columns-2 lg:columns-3">
            {photos.map((p) => (
              <li key={p.src} className="mb-4 break-inside-avoid">
                <ImageReveal className="relative bg-navy-800"><Image src={p.src} alt={p.alt} width={720} height={720} sizes="(min-width:1024px) 33vw, 100vw" className="h-auto w-full" /></ImageReveal>
                {p.caption && <p className="mt-2 text-[13px] text-white/60">{p.caption}</p>}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
