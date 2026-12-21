import { PageHeader } from "@/components/ui/Section";
import { ProductBrowser, type BrowserItem } from "@/components/shop/ProductBrowser";
import { ButtonLink } from "@/components/ui/Button";
import { catalogCategories } from "@/content/catalog";
import { getCatalog } from "@/lib/data/catalog";
import { getProducts } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "Coating Products | Kolhapur",
  description: "ADD MET coatings: chemical nickel, ENLUBE, nickel carbide, nickel silicon dioxide, passivation and mechanical treatment. Enquire for a quote.",
  path: "/products",
});

export const revalidate = 300;

export default async function ProductsPage() {
  const catalog = await getCatalog();
  // Every product, with the text search runs against; filtering by ?category / ?q happens in the browser.
  const items: BrowserItem[] = catalog.map((p) => ({
    href: p.href, name: p.name, short: p.short, category: p.category.name, categorySlug: p.category.slug,
    image: p.images[0]?.src, imageAlt: p.images[0]?.alt, tags: p.properties,
    search: [p.name, p.short, ...p.properties, ...p.applications].join(" ").toLowerCase(),
  }));
  // Products the admin has published (only when the online store is connected), shown without prices.
  const extra = await getProducts({}).catch(() => []);
  for (const p of extra) items.push({ href: `/products/${p.slug}`, name: p.name, short: p.short_description, category: p.category?.name, image: p.image, imageAlt: p.imageAlt, search: [p.name, p.short_description ?? ""].join(" ").toLowerCase() });

  return (
    <>
      <PageHeader fx="blur" eyebrow="Products" title="Coatings & surface treatments" intro="Browse ADD MET's coatings. Open any product for its properties, benefits and applications, then send an enquiry — our team replies with a quotation for your components." />
      <section className="py-14 sm:py-20">
        <div className="container-x">
          <ProductBrowser items={items} categories={catalogCategories.map((c) => ({ slug: c.slug, name: c.name }))} />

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
