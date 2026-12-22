import { siteUrl } from "@/lib/env";
import { AI_AGENTS, PRIVATE_PATHS } from "@/lib/aiAgents";

// A route instead of robots.ts: Next's robots metadata cannot express a Content-Signal line.
export const dynamic = "force-static";

export function GET() {
  const body = [
    "# Everyone may read the public pages. AI agents are named so the permission is explicit:",
    "# they may read, and nothing else (see /llms.txt).",
    "User-agent: *",
    ...AI_AGENTS.map((a) => `User-agent: ${a}`),
    // How the content may be used (https://contentsignals.org): search engines and AI
    // assistants may read and quote the site, but it is not offered for model training.
    "Content-Signal: search=yes, ai-input=yes, ai-train=no",
    "Allow: /",
    ...PRIVATE_PATHS.map((p) => `Disallow: ${p}`),
    "",
    `Sitemap: ${siteUrl}/sitemap.xml`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
