import type { Metadata } from "next";
import { absUrl, siteUrl } from "@/lib/env";

export function pageMetadata(opts: {
  title: string;
  description: string;
  path: string;
  image?: string;
  noindex?: boolean;
  keywords?: string[];
  /** Point search engines at another page that carries the same content. */
  canonicalPath?: string;
}): Metadata {
  const url = absUrl(opts.path);
  const image = opts.image ? (opts.image.startsWith("http") ? opts.image : `${new URL(siteUrl).origin}${opts.image}`) : `${siteUrl}/opengraph-image`;
  return {
    title: opts.title,
    description: opts.description,
    keywords: opts.keywords,
    alternates: { canonical: absUrl(opts.canonicalPath ?? opts.path) },
    openGraph: {
      title: `${opts.title} | ADD MET Surface Technology`,
      description: opts.description,
      url,
      siteName: "ADD MET Surface Technology",
      locale: "en_IN",
      type: "website",
      // Only the generated card has known dimensions; photos vary.
      images: [opts.image ? { url: image } : { url: image, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title: `${opts.title} | ADD MET Surface Technology`, description: opts.description, images: [image] },
    robots: opts.noindex ? { index: false, follow: true } : undefined,
  };
}
