import "server-only";
import { cache } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/env";
import { treatments as verifiedTreatments, type Treatment } from "@/content/treatments";
import { industries as verifiedIndustries } from "@/content/company";
import { publicAssetUrl } from "@/lib/supabase/storage";

/**
 * Public read layer. Uses the anon key WITHOUT cookies so pages can be cached,
 * and RLS guarantees only published rows are returned.
 * If Supabase is not configured yet, services and industries fall back to the
 * verified company content; products/certifications/documents return empty
 * (nothing has been verified for those yet).
 */
let anon: SupabaseClient | null = null;
function db(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  anon ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  return anon;
}

type ServiceRow = {
  slug: string; name: string; short: string | null; overview: string[]; properties: string[]; benefits: string[];
  applications: string[]; specs: { label: string; value: string }[]; industry_slugs: string[];
  images: { src: string; alt: string }[]; sort_order: number;
  category_slug: string | null;
  before_after: { before: string; after: string; alt?: string; caption?: string; illustration?: boolean } | null;
};
const asset = (p: string) => publicAssetUrl(p) ?? p;
const toTreatment = (r: ServiceRow): Treatment => ({
  slug: r.slug, name: r.name, short: r.short ?? "", overview: r.overview, properties: r.properties,
  benefits: r.benefits, applications: r.applications, specs: r.specs, industries: r.industry_slugs,
  images: r.images.map((i) => ({ ...i, src: asset(i.src) })), sortOrder: r.sort_order,
  category: r.category_slug ?? undefined,
  beforeAfter: r.before_after?.before && r.before_after?.after
    ? { ...r.before_after, before: asset(r.before_after.before), after: asset(r.before_after.after), alt: r.before_after.alt || r.name }
    : undefined,
});

export const getServices = cache(async (): Promise<Treatment[]> => {
  const c = db();
  if (!c) return verifiedTreatments;
  const { data, error } = await c.from("services").select("*").order("sort_order");
  if (error) {
    // Never take the whole site down because the database is unreachable: show the verified content.
    console.error("getServices failed, using built-in content", error.message);
    return verifiedTreatments;
  }
  return (data as ServiceRow[]).map(toTreatment);
});

export const getService = cache(async (slug: string) => (await getServices()).find((s) => s.slug === slug) ?? null);

export type Industry = { slug: string; name: string; description: string | null };
export const getIndustries = cache(async (): Promise<Industry[]> => {
  const c = db();
  if (!c) return verifiedIndustries.map((i) => ({ slug: i.slug, name: i.name, description: null }));
  const { data, error } = await c.from("industries").select("slug,name,description").order("sort_order");
  if (error) throw error;
  return data as Industry[];
});

export type Category = { id: string; slug: string; name: string; description: string | null };
export const getCategories = cache(async (): Promise<Category[]> => {
  const c = db();
  if (!c) return [];
  const { data, error } = await c.from("product_categories").select("id,slug,name,description").order("sort_order");
  if (error) throw error;
  return data as Category[];
});

export type ProductCard = {
  id: string; slug: string; name: string; sku: string | null; short_description: string | null;
  purchase_mode: "fixed_price" | "quote_only" | "unavailable"; price_paise: number | null;
  stock_status: "in_stock" | "made_to_order" | "out_of_stock"; is_featured: boolean;
  category: { slug: string; name: string } | null; image: string | null; imageAlt: string;
  created_at: string;
};

const CARD_SELECT =
  "id,slug,name,sku,short_description,purchase_mode,price_paise,stock_status,is_featured,created_at,category:product_categories(slug,name),product_images(storage_path,alt,sort_order)";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toCard(r: any): ProductCard {
  const imgs = [...(r.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  return { ...r, category: r.category ?? null, image: publicAssetUrl(imgs[0]?.storage_path), imageAlt: imgs[0]?.alt || r.name };
}

export type ProductQuery = { q?: string; category?: string; sort?: string; availability?: string; featured?: boolean };

export async function getProducts(query: ProductQuery = {}): Promise<ProductCard[]> {
  const c = db();
  if (!c) return [];
  let req = c.from("products").select(CARD_SELECT);
  if (query.q) {
    const term = query.q.replace(/[%_,()]/g, " ").trim().slice(0, 80);
    if (term) req = req.or(`name.ilike.%${term}%,short_description.ilike.%${term}%,sku.ilike.%${term}%`);
  }
  if (query.availability === "buy") req = req.eq("purchase_mode", "fixed_price");
  if (query.availability === "quote") req = req.eq("purchase_mode", "quote_only");
  if (query.featured) req = req.eq("is_featured", true);
  switch (query.sort) {
    case "price-asc": req = req.order("price_paise", { ascending: true, nullsFirst: false }); break;
    case "price-desc": req = req.order("price_paise", { ascending: false, nullsFirst: false }); break;
    case "name": req = req.order("name"); break;
    default: req = req.order("created_at", { ascending: false });
  }
  const { data, error } = await req.limit(120);
  if (error) throw error;
  let cards = (data ?? []).map(toCard);
  if (query.category) cards = cards.filter((p) => p.category?.slug === query.category);
  return cards;
}

export type ProductDetail = ProductCard & {
  description: string | null; applications: string[]; properties: string[]; benefits: string[]; industries: string[]; gst_rate: number; shipping_paise: number;
  datasheet: string | null; images: { src: string; alt: string }[];
  specs: { label: string; value: string }[];
  variants: { id: string; name: string; sku: string | null; price_paise: number | null; stock_status: string }[];
  category_id: string | null;
};

export const getProduct = cache(async (slug: string): Promise<ProductDetail | null> => {
  const c = db();
  if (!c) return null;
  const { data, error } = await c
    .from("products")
    .select(
      `${CARD_SELECT},description,applications,properties,benefits,industries,gst_rate,shipping_paise,datasheet_path,category_id,product_specifications(label,value,sort_order),product_variants(id,name,sku,price_paise,stock_status,sort_order)`,
    )
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r = data as any;
  const by = (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order;
  return {
    ...toCard(r),
    description: r.description, applications: r.applications ?? [], properties: r.properties ?? [], benefits: r.benefits ?? [], industries: r.industries ?? [], gst_rate: Number(r.gst_rate),
    shipping_paise: r.shipping_paise, category_id: r.category_id,
    datasheet: publicAssetUrl(r.datasheet_path),
    images: [...r.product_images].sort(by).map((i: { storage_path: string; alt: string }) => ({ src: publicAssetUrl(i.storage_path)!, alt: i.alt || r.name })),
    specs: [...r.product_specifications].sort(by),
    variants: [...r.product_variants].sort(by),
  };
});

export async function getRelatedProducts(p: ProductDetail): Promise<ProductCard[]> {
  if (!p.category) return [];
  return (await getProducts({ category: p.category.slug })).filter((x) => x.id !== p.id).slice(0, 4);
}

export type Certification = { id: string; name: string; issuer: string | null; certificate_number: string | null; valid_until: string | null; file: string | null; image: string | null };
export const getCertifications = cache(async (): Promise<Certification[]> => {
  const c = db();
  if (!c) return [];
  const { data, error } = await c.from("certifications").select("*").order("sort_order");
  if (error) throw error;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any[]).map((r) => ({ ...r, file: publicAssetUrl(r.file_path), image: publicAssetUrl(r.image_path) }));
});

export type DocumentItem = { id: string; title: string; description: string | null; category: string; url: string; file_size_bytes: number | null };
export const getDocuments = cache(async (): Promise<DocumentItem[]> => {
  const c = db();
  if (!c) return [];
  const { data, error } = await c.from("documents").select("*").order("sort_order");
  if (error) throw error;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any[]).map((r) => ({ ...r, url: publicAssetUrl(r.file_path)! }));
});

export type GalleryImage = { src: string; alt: string; caption: string | null };
export const getGallery = cache(async (): Promise<GalleryImage[]> => {
  const c = db();
  if (!c) return [];
  const { data, error } = await c.from("gallery_images").select("storage_path,alt,caption").order("sort_order");
  if (error) throw error;
  return (data ?? []).map((r) => ({ src: publicAssetUrl(r.storage_path)!, alt: r.alt, caption: r.caption }));
});

export const getContent = cache(async (key: string) => {
  const c = db();
  if (!c) return null;
  const { data } = await c.from("website_content").select("title,body,data").eq("key", key).maybeSingle();
  return data as { title: string | null; body: string | null; data: Record<string, unknown> } | null;
});

export type ContactInfo = { phone: string; email: string; addressLines: string[]; gstin: string };
export const getContact = cache(async (): Promise<ContactInfo> => {
  const { company } = await import("@/content/company");
  const fallback: ContactInfo = {
    phone: company.phone, email: company.email, gstin: company.gstin,
    addressLines: [company.address.line1, `${company.address.locality}, ${company.address.city} – ${company.address.postalCode}`, company.address.region + ", India"],
  };
  const c = db();
  if (!c) return fallback;
  const { data } = await c.from("website_settings").select("value").eq("key", "contact").maybeSingle();
  const v = data?.value as { phone?: string; email?: string; gstin?: string; addressLines?: string[] } | undefined;
  return { ...fallback, ...Object.fromEntries(Object.entries(v ?? {}).filter(([, x]) => x)) } as ContactInfo;
});
