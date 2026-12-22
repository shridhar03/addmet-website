import { treatments, type Treatment } from "./treatments";

/**
 * Enquiry-only product catalogue built from ADD MET's treatment sheets
 * (the PDFs). No prices: each product page explains the coating and lets the
 * customer send an enquiry to buy.
 */
export type CatalogCategory = { slug: string; name: string };
export const catalogCategories: CatalogCategory[] = [
  { slug: "electroless-nickel", name: "Electroless nickel coatings" },
  { slug: "lubricious", name: "Lubricious & non-stick coatings" },
  { slug: "finishing", name: "Surface finishing treatments" },
];

export const categoryOf: Record<string, string> = {
  "chemical-nickel": "electroless-nickel",
  "electroless-nickel-carbide": "electroless-nickel",
  "black-electroless-nickel": "electroless-nickel",
  "electroless-nickel-ptfe": "lubricious",
  "electroless-nickel-silicon-dioxide": "lubricious",
  "enlube-coating": "lubricious",
  "stainless-steel-passivation": "finishing",
  "mechanical-surface-treatment": "finishing",
};

export type CatalogProduct = Omit<Treatment, "category"> & { category: CatalogCategory; href: string };

/** Turns surface treatments (built-in or from the admin database) into catalogue products. */
export function toCatalog(list: Treatment[]): CatalogProduct[] {
  return list
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((t) => ({
      ...t,
      category: catalogCategories.find((c) => c.slug === (t.category ?? categoryOf[t.slug])) ?? catalogCategories[0],
      href: `/products/${t.slug}`,
    }));
}

/** Built-in catalogue. Pages should prefer getCatalog() (src/lib/data/catalog.ts), which follows the admin panel. */
export const catalog: CatalogProduct[] = toCatalog(treatments);

export const getCatalogProduct = (slug: string) => catalog.find((p) => p.slug === slug) ?? null;

export function filterCatalog({ q, category }: { q?: string; category?: string }) {
  const term = q?.trim().toLowerCase();
  return catalog.filter((p) =>
    (!category || p.category.slug === category) &&
    (!term || [p.name, p.short, ...p.properties, ...p.applications].some((s) => s.toLowerCase().includes(term))),
  );
}
