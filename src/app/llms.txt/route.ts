import { getContact, getIndustries, getServices } from "@/lib/data/public";
import { llmsTxt, textResponse } from "@/lib/seo/llms";

export const dynamic = "force-static";
export const revalidate = 3600;

/** Summary of the site for AI assistants (https://llmstxt.org). Follows the services in the admin panel. */
export async function GET() {
  const [services, contact, industries] = await Promise.all([getServices(), getContact(), getIndustries()]);
  return textResponse(llmsTxt(services, contact, industries));
}
