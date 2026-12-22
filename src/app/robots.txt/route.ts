import { siteUrl } from "@/lib/env";

// A route instead of robots.ts: Next's robots metadata cannot express a Content-Signal line.
export const dynamic = "force-static";

const disallow = ["/admin", "/api", "/cart", "/checkout", "/account", "/order-confirmation", "/auth"];

export function GET() {
  const body = [
    "User-agent: *",
    // How the content may be used (https://contentsignals.org): search engines and AI
    // assistants may read and quote the site, but it is not offered for model training.
    "Content-Signal: search=yes, ai-input=yes, ai-train=no",
    "Allow: /",
    ...disallow.map((p) => `Disallow: ${p}`),
    "",
    `Host: ${new URL(siteUrl).origin}`,
    `Sitemap: ${siteUrl}/sitemap.xml`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
