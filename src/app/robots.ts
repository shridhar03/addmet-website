import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";
import { AI_AGENTS, PRIVATE_PATHS } from "@/lib/aiAgents";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
      // Named so the permission is explicit: AI agents may read public pages, nothing else.
      { userAgent: [...AI_AGENTS], allow: "/", disallow: PRIVATE_PATHS },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
