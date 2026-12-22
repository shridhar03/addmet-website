import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Package } from "lucide-react";

export type CatalogCardData = {
  href: string; name: string; short?: string | null; category?: string | null;
  image?: string | null; imageAlt?: string; tags?: string[];
};

/** Product card for the enquiry-only catalogue: no price, a clear path to details and enquiry. */
export function CatalogCard({ p, priority = false, as: Heading = "h3" }: { p: CatalogCardData; priority?: boolean; as?: "h2" | "h3" }) {
  return (
    <Link
      href={p.href}
      className="group flex h-full flex-col overflow-hidden rounded-[6px] border border-line bg-white transition-all duration-500 hover:-translate-y-1 hover:border-steel-600/40 hover:shadow-[0_24px_48px_-24px_rgba(7,20,38,0.4)] focus-visible:-translate-y-1"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-mist">
        {p.image ? (
          <Image src={p.image} alt={p.imageAlt || p.name} fill priority={priority} sizes="(min-width:1280px) 25vw, (min-width:640px) 50vw, 88vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
        ) : (
          <div className="grid h-full place-items-center text-ink/25"><Package className="size-10" aria-hidden /></div>
        )}
        {p.category && (
          <span className="absolute left-3 top-3 rounded-full bg-navy-900/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white backdrop-blur">{p.category}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <Heading className="text-[17px] font-semibold leading-snug text-navy-900">{p.name}</Heading>
        {p.short && <p className="mt-2 line-clamp-3 text-[14px] leading-relaxed text-ink/70">{p.short}</p>}
        {p.tags && p.tags.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {p.tags.slice(0, 3).map((t) => <li key={t} className="rounded-full bg-mist px-2.5 py-1 text-[11px] font-medium text-navy-800">{t}</li>)}
          </ul>
        )}
        <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-[13px] font-semibold text-steel-600 group-hover:text-navy-900">
          View details &amp; enquire <ArrowUpRight aria-hidden className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
