import { siteMarkdown } from "@/lib/seo/siteMarkdown";

export const revalidate = 3600;

export async function GET() {
  return new Response(await siteMarkdown(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
