import "server-only";
import { cache } from "react";
import { isDbConfigured, json, query, one } from "@/lib/db/mysql";
import { treatments as verifiedTreatments, type Treatment } from "@/content/treatments";
import { industries as verifiedIndustries, company } from "@/content/company";
import { publicAssetUrl } from "@/lib/assets";

/**
 * Public read layer. Only published rows are returned. If the database is not
 * configured (e.g. the static GitHub Pages build) or can't be reached, services
 * and industries fall back to the verified company content in src/content.
 */
type ServiceRow = Record<string, unknown> & { slug: string; name: string; short: string | null; sort_order: number; category_slug: string | null };
type BA = { before: string; after: string; alt?: string; caption?: string; illustration?: boolean };
const asset = (p: string) => publicAssetUrl(p) ?? p;

const toTreatment = (r: ServiceRow): Treatment => {
  const ba = json<BA | null>(r.before_after, null);
  return {
    slug: r.slug, name: r.name, short: r.short ?? "",
    overview: json(r.overview, []), properties: json(r.properties, []), benefits: json(r.benefits, []),
    applications: json(r.applications, []), specs: json(r.specs, []), industries: json(r.industry_slugs, []),
    images: json<{ src: string; alt: string }[]>(r.images, []).map((i) => ({ ...i, src: asset(i.src) })),
    sortOrder: Number(r.sort_order), category: r.category_slug ?? undefined,
    beforeAfter: ba?.before && ba?.after ? { ...ba, before: asset(ba.before), after: asset(ba.after), alt: ba.alt || r.name } : undefined,
  };
};

async function safe<T>(label: string, fallback: T, fn: () => Promise<T>): Promise<T> {
  if (!isDbConfigured) return fallback;
  try { return await fn(); } catch (e) {
    // Never take the whole site down because the database is unreachable.
    console.error(`${label} failed, using built-in content`, (e as Error).message);
    return fallback;
  }
}

export const getServices = cache(async (): Promise<Treatment[]> =>
  safe("getServices", verifiedTreatments, async () =>
    (await query<ServiceRow>("SELECT * FROM services WHERE status = 'published' AND is_verified = 1 ORDER BY sort_order, name")).map(toTreatment)));

export const getService = cache(async (slug: string) => (await getServices()).find((s) => s.slug === slug) ?? null);

export type Industry = { slug: string; name: string; description: string | null };
export const getIndustries = cache(async (): Promise<Industry[]> =>
  safe("getIndustries", verifiedIndustries.map((i) => ({ slug: i.slug, name: i.name, description: null })), () =>
    query<Industry>("SELECT slug, name, description FROM industries WHERE status = 'published' ORDER BY sort_order")));

export type Certification = { id: string; name: string; issuer: string | null; certificate_number: string | null; valid_until: string | null; file: string | null; image: string | null };
export const getCertifications = cache(async (): Promise<Certification[]> =>
  safe("getCertifications", [], async () =>
    (await query<Record<string, string | null>>("SELECT * FROM certifications WHERE status = 'published' ORDER BY sort_order")).map((r) => ({
      id: r.id!, name: r.name!, issuer: r.issuer, certificate_number: r.certificate_number,
      valid_until: r.valid_until ? new Date(r.valid_until).toISOString().slice(0, 10) : null,
      file: publicAssetUrl(r.file_path), image: publicAssetUrl(r.image_path),
    }))));

export type DocumentItem = { id: string; title: string; description: string | null; category: string; url: string; file_size_bytes: number | null };
export const getDocuments = cache(async (): Promise<DocumentItem[]> =>
  safe("getDocuments", [], async () =>
    (await query<Record<string, string | null>>("SELECT * FROM documents WHERE status = 'published' ORDER BY sort_order")).map((r) => ({
      id: r.id!, title: r.title!, description: r.description, category: r.category!, url: publicAssetUrl(r.file_path)!, file_size_bytes: null,
    }))));

export type GalleryImage = { src: string; alt: string; caption: string | null };
export const getGallery = cache(async (): Promise<GalleryImage[]> =>
  safe("getGallery", [], async () =>
    (await query<{ storage_path: string; alt: string; caption: string | null }>(
      "SELECT storage_path, alt, caption FROM gallery_images WHERE status = 'published' ORDER BY sort_order")).map((r) => ({ src: publicAssetUrl(r.storage_path)!, alt: r.alt, caption: r.caption }))));

export const getContent = cache(async (key: string) =>
  safe("getContent", null, async () => {
    const r = await one<{ title: string | null; body: string | null; data: unknown }>("SELECT title, body, data FROM website_content WHERE `key` = ?", [key]);
    return r ? { title: r.title, body: r.body, data: json<Record<string, unknown>>(r.data, {}) } : null;
  }));

export type ContactInfo = { phone: string; email: string; addressLines: string[]; gstin: string; grievanceOfficer: string };
export const getContact = cache(async (): Promise<ContactInfo> => {
  const fallback: ContactInfo = {
    phone: company.phone, email: company.email, gstin: company.gstin, grievanceOfficer: company.grievanceOfficer,
    addressLines: [company.address.line1, `${company.address.locality}, ${company.address.city} – ${company.address.postalCode}`, company.address.region + ", India"],
  };
  return safe("getContact", fallback, async () => {
    const r = await one<{ value: unknown }>("SELECT value FROM website_settings WHERE `key` = 'contact' AND is_public = 1");
    const v = json<{ phone?: string; email?: string; gstin?: string; grievanceOfficer?: string; addressLines?: string[] } | null>(r?.value, null);
    return { ...fallback, ...Object.fromEntries(Object.entries(v ?? {}).filter(([, x]) => x)) } as ContactInfo;
  });
});
