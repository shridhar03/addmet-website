import { siteMarkdown } from "@/lib/seo/siteMarkdown";

/**
 * Markdown version of the home page. The middleware sends requests for "/" that
 * ask for text/markdown here. Not stored by shared caches, so a CDN never serves
 * Markdown to a browser that asked for the home page.
 */
export const revalidate = 3600;

export async function GET() {
  return new Response(await siteMarkdown(), {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "private, no-store", Vary: "Accept" },
  });
}
