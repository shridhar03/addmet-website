import type { MetadataRoute } from "next";
import { absUrl } from "@/lib/env";
import { getServices } from "@/lib/data/public";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const statics = ["/", "/about", "/surface-treatments", "/products", "/industries", "/applications", "/technology", "/quality",
    "/certifications", "/resources", "/contact", "/request-quote", "/privacy-policy", "/privacy-request", "/terms", "/shipping-returns"];
  const services = await getServices();
  const legal = ["/privacy-policy", "/privacy-request", "/terms", "/shipping-returns"];
  return [
    ...statics.map((p) => ({
      url: absUrl(p),
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: p === "/" ? 1 : ["/contact", "/request-quote", "/surface-treatments"].includes(p) ? 0.8 : legal.includes(p) ? 0.3 : 0.6,
    })),
    // Treatment pages are the main landing pages for local searches.
    ...services.map((s) => ({ url: absUrl(`/surface-treatments/${s.slug}`), lastModified: now, changeFrequency: "monthly" as const, priority: 0.9 })),
  ];
}
