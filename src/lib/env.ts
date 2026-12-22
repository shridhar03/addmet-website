/** Centralised environment access. Server-only values are read lazily inside server code. */
// The GitHub Pages build falls back to its public address, so canonical links,
// the sitemap and structured data never point search engines at localhost.
const defaultSiteUrl = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1"
  ? "https://shridhar03.github.io/addmet-website"
  : "http://localhost:3000";
// The site first ran on a misspelled domain. A NEXT_PUBLIC_SITE_URL that still names it is read as
// the current domain, so pages never point search engines at the retired address.
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || defaultSiteUrl)
  .replace("addmetsurfacetechnolgy.com", "addmetsurfacetechnology.com")
  .replace(/\/$/, "");

/**
 * Absolute URL for a page path. The static export uses trailing slashes
 * (next.config.ts), so canonical and sitemap URLs match the address GitHub
 * Pages actually serves instead of one that redirects.
 */
export function absUrl(path: string): string {
  const p = path === "/" ? "" : path.replace(/\/$/, "");
  const slash = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1" ? "/" : p ? "" : "/";
  return `${siteUrl}${p}${slash}`;
}

export function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required environment variable: ${name}`);
  return v;
}
