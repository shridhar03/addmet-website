/**
 * Sub-path the site is served from. Empty for a normal deployment; set to
 * "/addmet-website" for the GitHub Pages build (see next.config.ts).
 * next/link adds it automatically, but plain asset URLs (next/image src,
 * canvas images, raw <a>) must be wrapped with withBase().
 */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const withBase = (p: string) => (p.startsWith("/") && !p.startsWith("//") ? `${basePath}${p}` : p);
/** True in the static GitHub Pages build, where there are no API routes. */
export const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";
