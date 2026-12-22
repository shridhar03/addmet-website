import { getContact, getIndustries, getServices } from "@/lib/data/public";
import { llmsTxt } from "@/lib/seo/llms";

/**
 * Markdown version of the home page. The middleware sends requests for "/" that
 * ask for text/markdown here. Not stored by shared caches, so a CDN never serves
 * Markdown to a browser that asked for the home page.
 */
export const revalidate = 3600;

export async function GET() {
  const [services, contact, industries] = await Promise.all([getServices(), getContact(), getIndustries()]);
  return new Response(llmsTxt(services, contact, industries), {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "private, no-store", Vary: "Accept" },
  });
}
