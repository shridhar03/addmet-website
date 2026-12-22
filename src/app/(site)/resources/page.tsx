import { Download } from "lucide-react";
import { PageHeader, AwaitingContent } from "@/components/ui/Section";
import { ButtonLink } from "@/components/ui/Button";
import { getDocuments } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;
// An empty page is kept out of search results until something is published.
export async function generateMetadata() {
  return pageMetadata({ title: "Resources & Downloads", description: "Technical data sheets and brochures for electroless nickel plating and surface coatings from ADD MET Surface Technology, Kolhapur.", path: "/resources", noindex: (await getDocuments()).length === 0 });
}

const size = (b: number | null) => (b ? (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.ceil(b / 1024)} KB`) : "");

export default async function ResourcesPage() {
  const docs = await getDocuments();
  const groups = docs.reduce<Record<string, typeof docs>>((acc, d) => ((acc[d.category] ??= []).push(d), acc), {});
  return (
    <>
      <PageHeader eyebrow="Resources" title="Technical documents & downloads" />
      <section className="py-20 sm:py-24">
        <div className="container-x grid gap-12">
          {docs.length === 0 ? (
            <>
              <AwaitingContent title="Documents are being prepared" body="Data sheets and brochures will be listed here once ADD MET publishes them. In the meantime, our team can send technical information on request." />
              <div><ButtonLink href="/contact">Request technical information</ButtonLink></div>
            </>
          ) : (
            Object.entries(groups).map(([cat, list]) => (
              <div key={cat}>
                <h2 className="font-mono text-[12px] uppercase tracking-[0.18em] text-steel-600">{cat}</h2>
                <ul className="mt-4 divide-y divide-line border-y border-line">
                  {list.map((d) => (
                    <li key={d.id}>
                      <a href={d.url} target="_blank" rel="noopener" className="group flex items-center justify-between gap-6 py-5">
                        <span><span className="block font-semibold text-navy-900 group-hover:text-steel-600">{d.title}</span>{d.description && <span className="mt-1 block text-[14px] text-ink/70">{d.description}</span>}</span>
                        <span className="flex shrink-0 items-center gap-2 text-[13px] text-ink/70">{size(d.file_size_bytes)}<Download className="size-4 text-steel-600" aria-hidden /></span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      </section>
    </>
  );
}
