import Link from "next/link";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/ui/Section";
import { CatalogCard, type CatalogCardData } from "@/components/shop/CatalogCard";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/motion/Reveal";
import { catalogCategories, filterCatalog } from "@/content/catalog";
import { getProducts } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "Products",
  description: "ADD MET coatings and surface treatments — chemical nickel, ENLUBE, electroless nickel carbide and silicon dioxide, passivation and mechanical treatment. Send an enquiry for your components.",
  path: "/products",
});

type SP = Promise<{ q?: string; category?: string }>;

export default async function ProductsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const category = catalogCategories.some((c) => c.slug === sp.category) ? sp.category : undefined;
  const q = sp.q?.slice(0, 80);

  const items: CatalogCardData[] = filterCatalog({ q, category }).map((p) => ({
    href: p.href, name: p.name, short: p.short, category: p.category.name,
    image: p.images[0]?.src, imageAlt: p.images[0]?.alt, tags: p.properties,
  }));
  // Products the admin has published (only when the online store is connected), shown without prices.
  if (!category) {
    const extra = await getProducts({ q }).catch(() => []);
    for (const p of extra) items.push({ href: `/products/${p.slug}`, name: p.name, short: p.short_description, category: p.category?.name, image: p.image, imageAlt: p.imageAlt });
  }

  const chip = (slug: string | undefined, label: string) => {
    const on = slug === category;
    const params = new URLSearchParams();
    if (slug) params.set("category", slug);
    if (q) params.set("q", q);
    const qs = params.toString();
    return (
      <Link
        key={label}
        href={`/products${qs ? `?${qs}` : ""}`}
        aria-current={on ? "page" : undefined}
        className={`inline-flex min-h-10 items-center whitespace-nowrap rounded-full border px-4 text-[13px] font-medium transition-colors ${on ? "border-navy-900 bg-navy-900 text-white" : "border-line bg-white text-navy-900 hover:border-steel-600"}`}
      >
        {label}
      </Link>
    );
  };

  return (
    <>
      <PageHeader fx="blur" eyebrow="Products" title="Coatings & surface treatments" intro="Browse ADD MET's coatings. Open any product for its properties, benefits and applications, then send an enquiry — our team replies with a quotation for your components." />
      <section className="py-14 sm:py-20">
        <div className="container-x">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <nav aria-label="Product categories" className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
              <div className="flex gap-2">
                {chip(undefined, "All products")}
                {catalogCategories.map((c) => chip(c.slug, c.name))}
              </div>
            </nav>
            <form action="/products" role="search" className="relative w-full lg:w-80">
              {category && <input type="hidden" name="category" value={category} />}
              <label htmlFor="q" className="sr-only">Search products</label>
              <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink/40" />
              <input id="q" name="q" type="search" defaultValue={q} placeholder="Search coatings, properties…" className="field rounded-full pl-10" />
            </form>
          </div>

          <p className="mt-6 text-[14px] text-ink/60" aria-live="polite">{items.length} {items.length === 1 ? "product" : "products"}</p>
          {items.length ? (
            <ul className="mt-5 grid gap-5 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
              {items.map((p, i) => (
                <li key={p.href}><Reveal delay={(i % 3) * 0.06} className="h-full"><CatalogCard p={p} priority={i < 3} /></Reveal></li>
              ))}
            </ul>
          ) : (
            <div className="mt-6 rounded-[6px] border border-line bg-white p-10 text-center">
              <p className="text-ink/70">No products match your search.</p>
              <ButtonLink href="/products" variant="outline-dark" className="mt-5" arrow={false}>Show all products</ButtonLink>
            </div>
          )}

          <div className="mt-16 flex flex-col items-start gap-5 rounded-[6px] bg-navy-900 p-8 text-white sm:p-10 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="eyebrow text-gold-400">Not sure which coating?</p>
              <p className="mt-3 max-w-xl text-lg">Tell us the material, size and working conditions of your part. We&apos;ll recommend the right surface.</p>
            </div>
            <ButtonLink href="/request-quote">Request a quote</ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
