import type { Metadata } from "next";
import { siteUrl } from "@/lib/env";

export function pageMetadata(opts: { title: string; description: string; path: string; image?: string; noindex?: boolean }): Metadata {
  const url = `${siteUrl}${opts.path}`;
  return {
    title: opts.title,
    description: opts.description,
    alternates: { canonical: url },
    openGraph: {
      title: `${opts.title} | ADD MET Surface Technology`,
      description: opts.description,
      url,
      siteName: "ADD MET Surface Technology",
      locale: "en_IN",
      type: "website",
      images: [{ url: opts.image ?? `${siteUrl}/opengraph-image`, width: 1200, height: 630 }],
    },
    robots: opts.noindex ? { index: false, follow: false } : undefined,
  };
}
