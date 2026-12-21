import type { MetadataRoute } from "next";
import { absUrl } from "@/lib/env";
import { getProducts, getServices } from "@/lib/data/public";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const statics = ["/", "/about", "/surface-treatments", "/products", "/industries", "/applications", "/technology", "/quality",
    "/certifications", "/resources", "/contact", "/request-quote", "/privacy-policy", "/terms", "/shipping-returns"];
  const [services, products] = await Promise.all([getServices(), getProducts()]);
  const legal = ["/privacy-policy", "/terms", "/shipping-returns"];
  return [
    ...statics.map((p) => ({
      url: absUrl(p),
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: p === "/" ? 1 : ["/contact", "/request-quote", "/surface-treatments"].includes(p) ? 0.8 : legal.includes(p) ? 0.3 : 0.6,
    })),
    // Treatment pages are the main landing pages for local searches.
    ...services.map((s) => ({ url: absUrl(`/surface-treatments/${s.slug}`), lastModified: now, changeFrequency: "monthly" as const, priority: 0.9 })),
    // Shop products from the database (the catalogue pages share treatment content and point to them as canonical).
    ...products.map((p) => ({ url: absUrl(`/products/${p.slug}`), lastModified: new Date(p.created_at), priority: 0.5 })),
  ];
}
