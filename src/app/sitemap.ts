import type { MetadataRoute } from "next";
import { absUrl, siteUrl } from "@/lib/env";
import { getCertifications, getDocuments, getServices } from "@/lib/data/public";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const statics = ["/", "/about", "/surface-treatments", "/products", "/industries", "/applications", "/technology", "/quality",
    "/certifications", "/resources", "/contact", "/request-quote", "/privacy-policy", "/privacy-request", "/terms", "/shipping-returns"];
  const [services, certs, docs] = await Promise.all([getServices(), getCertifications(), getDocuments()]);
  // Pages with nothing published yet are noindex, so they stay out of the sitemap too.
  const empty = [...(certs.length ? [] : ["/certifications"]), ...(docs.length ? [] : ["/resources"])];
  const legal = ["/privacy-policy", "/privacy-request", "/terms", "/shipping-returns"];
  return [
    ...statics.filter((p) => !empty.includes(p)).map((p) => ({
      url: absUrl(p),
      changeFrequency: "monthly" as const,
      priority: p === "/" ? 1 : ["/contact", "/request-quote", "/surface-treatments"].includes(p) ? 0.8 : legal.includes(p) ? 0.3 : 0.6,
    })),
    // Treatment pages are the main landing pages for local searches.
    ...services.map((s) => ({ url: absUrl(`/surface-treatments/${s.slug}`), changeFrequency: "monthly" as const, priority: 0.9,
      images: s.images.map((i) => (i.src.startsWith("http") ? i.src : `${new URL(siteUrl).origin}${i.src}`)) })),
  ];
}
