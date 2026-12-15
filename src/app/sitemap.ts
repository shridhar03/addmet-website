import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";
import { getProducts, getServices } from "@/lib/data/public";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const statics = ["", "/about", "/surface-treatments", "/products", "/industries", "/applications", "/technology", "/quality",
    "/certifications", "/resources", "/contact", "/request-quote", "/privacy-policy", "/terms", "/shipping-returns"];
  const [services, products] = await Promise.all([getServices(), getProducts()]);
  return [
    ...statics.map((p) => ({ url: `${siteUrl}${p}`, lastModified: now, changeFrequency: "monthly" as const, priority: p === "" ? 1 : 0.7 })),
    ...services.map((s) => ({ url: `${siteUrl}/surface-treatments/${s.slug}`, lastModified: now, priority: 0.9 })),
    ...products.map((p) => ({ url: `${siteUrl}/products/${p.slug}`, lastModified: new Date(p.created_at), priority: 0.6 })),
  ];
}
