"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { CatalogCard, type CatalogCardData } from "@/components/shop/CatalogCard";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/motion/Reveal";

export type BrowserItem = CatalogCardData & { categorySlug?: string; search: string };
type Category = { slug: string; name: string };

/**
 * Category chips, search and the product grid. Filtering runs in the browser
 * from the URL (?category=…&q=…), so it works on a static host too.
 */
export function ProductBrowser(props: { items: BrowserItem[]; categories: Category[] }) {
  // Before the URL is read (and for crawlers), show the full list.
  return (
    <Suspense fallback={<BrowserView {...props} />}>
      <FromUrl {...props} />
    </Suspense>
  );
}

function FromUrl(props: { items: BrowserItem[]; categories: Category[] }) {
  const sp = useSearchParams();
  const raw = sp.get("category") ?? undefined;
  const category = props.categories.some((c) => c.slug === raw) ? raw : undefined;
  const q = sp.get("q")?.slice(0, 80) || undefined;
  return <BrowserView {...props} category={category} q={q} />;
}

function BrowserView({ items, categories, category, q }: { items: BrowserItem[]; categories: Category[]; category?: string; q?: string }) {
  const router = useRouter();
  const [term, setTerm] = useState(q ?? "");
  useEffect(() => setTerm(q ?? ""), [q]);

  const t = q?.trim().toLowerCase();
  const shown = items.filter((p) => (!category || p.categorySlug === category) && (!t || p.search.includes(t)));

  const url = (cat?: string, query?: string) => {
    const params = new URLSearchParams();
    if (cat) params.set("category", cat);
    if (query) params.set("q", query);
    const qs = params.toString();
    return `/products${qs ? `?${qs}` : ""}`;
  };

  const chip = (slug: string | undefined, label: string) => {
    const on = slug === category;
    return (
      <Link
        key={label}
        href={url(slug, q)}
        scroll={false}
        aria-current={on ? "page" : undefined}
        className={`inline-flex min-h-10 items-center whitespace-nowrap rounded-full border px-4 text-[13px] font-medium transition-colors ${on ? "border-navy-900 bg-navy-900 text-white" : "border-line bg-white text-navy-900 hover:border-steel-600"}`}
      >
        {label}
      </Link>
    );
  };

  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Product categories" className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
          <div className="flex gap-2">
            {chip(undefined, "All products")}
            {categories.map((c) => chip(c.slug, c.name))}
          </div>
        </nav>
        <form
          role="search"
          className="relative w-full lg:w-80"
          onSubmit={(e) => { e.preventDefault(); router.push(url(category, term.trim().slice(0, 80) || undefined), { scroll: false }); }}
        >
          <label htmlFor="q" className="sr-only">Search products</label>
          <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink/40" />
          <input id="q" name="q" type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search coatings, properties…" className="field rounded-full pl-10" />
        </form>
      </div>

      <p className="mt-6 text-[14px] text-ink/70" aria-live="polite">{shown.length} {shown.length === 1 ? "product" : "products"}</p>
      {shown.length ? (
        <ul className="mt-5 grid gap-5 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
          {shown.map((p, i) => (
            <li key={p.href}>
              {/* The first row is on screen at once, so it doesn't wait for the reveal. */}
              {i < 3 ? <CatalogCard as="h2" p={p} priority={i === 0} /> : <Reveal delay={(i % 3) * 0.06} className="h-full"><CatalogCard as="h2" p={p} /></Reveal>}
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-[6px] border border-line bg-white p-10 text-center">
          <p className="text-ink/70">No products match your search.</p>
          <ButtonLink href="/products" variant="outline-dark" className="mt-5" arrow={false}>Show all products</ButtonLink>
        </div>
      )}
    </>
  );
}
