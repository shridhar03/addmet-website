import "server-only";
import { cache } from "react";
import { toCatalog, type CatalogProduct } from "@/content/catalog";
import { getServices } from "./public";

/**
 * The enquiry-only product catalogue. Follows the services managed in the
 * admin panel when the database is connected, and the built-in verified
 * content otherwise (for example the static GitHub Pages build).
 */
export const getCatalog = cache(async (): Promise<CatalogProduct[]> => toCatalog(await getServices()));

export const getCatalogItem = cache(async (slug: string) => (await getCatalog()).find((p) => p.slug === slug) ?? null);
