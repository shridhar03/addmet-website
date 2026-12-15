"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useEffect, useState, useTransition } from "react";

export function ProductFilters({ categories }: { categories: { slug: string; name: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [pending, start] = useTransition();

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    start(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  };
  // debounce search
  useEffect(() => {
    if (q === (params.get("q") ?? "")) return;
    const t = setTimeout(() => set("q", q.trim()), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); set("q", q.trim()); }} className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto]" aria-busy={pending}>
      <label className="relative">
        <span className="sr-only">Search products</span>
        <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink/40" />
        <input name="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or SKU" className="field pl-10" />
      </label>
      <label><span className="sr-only">Category</span>
        <select value={params.get("category") ?? ""} onChange={(e) => set("category", e.target.value)} className="field">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </label>
      <label><span className="sr-only">Availability</span>
        <select value={params.get("availability") ?? ""} onChange={(e) => set("availability", e.target.value)} className="field">
          <option value="">All products</option>
          <option value="buy">Buy online</option>
          <option value="quote">Quotation only</option>
        </select>
      </label>
      <label><span className="sr-only">Sort</span>
        <select value={params.get("sort") ?? ""} onChange={(e) => set("sort", e.target.value)} className="field">
          <option value="">Newest</option>
          <option value="name">Name A–Z</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
      </label>
    </form>
  );
}
