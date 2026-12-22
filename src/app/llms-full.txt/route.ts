import { getContact, getServices } from "@/lib/data/public";
import { llmsFullTxt, textResponse } from "@/lib/seo/llms";

export const dynamic = "force-static";
export const revalidate = 3600;

/** Summary of the site for AI assistants (https://llmstxt.org). Follows the services in the admin panel. */
export async function GET() {
  const [services, contact] = await Promise.all([getServices(), getContact()]);
  return textResponse(llmsFullTxt(services, contact));
}
