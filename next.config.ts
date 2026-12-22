import type { NextConfig } from "next";

// Content-Security-Policy: only our own scripts, styles and images, no framing, no plugins.
// 'unsafe-inline' is needed for Next.js's inline bootstrap scripts; 'unsafe-eval' only in development (React refresh).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-src 'none'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];

// GitHub Pages build (npm run build:pages): a fully static export served from
// https://<user>.github.io/addmet-website, without API routes or the admin panel.
// The full site (admin, enquiries, uploads) runs as a Node.js app on Hostinger.
const pages = process.env.GITHUB_PAGES === "true";
const basePath = pages ? process.env.PAGES_BASE_PATH ?? "/addmet-website" : "";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_STATIC_EXPORT: pages ? "1" : "" },
  ...(pages ? { output: "export" as const, basePath, trailingSlash: true } : {}),
  images: {
    unoptimized: pages,
    formats: ["image/avif", "image/webp"],
    // Uploaded photos get a new random name, so resized copies can be kept for a month.
    minimumCacheTTL: 2592000,
  },
  // Chrome compiles the framework files in the background instead of on the page's main thread
  // (https://v8.dev/blog/explicit-compile-hints). Other browsers ignore the comment.
  webpack(config, { isServer, dev, webpack }) {
    if (!isServer && !dev) {
      config.plugins.push(new webpack.BannerPlugin({
        banner: "//# allFunctionsCalledOnLoad", raw: true, entryOnly: false,
        // Files every page starts with are named id-hash.js; on-demand ones (the 3D library) are id.hash.js.
        test: /^static\/chunks\/[\w-]+-[0-9a-f]+\.js$/, stage: webpack.Compilation.PROCESS_ASSETS_STAGE_REPORT,
      }));
    }
    return config;
  },
  experimental: { optimizePackageImports: ["lucide-react", "@react-three/drei"] },
  // One address per page: the bare domain, and the misspelled domain the site first used, move
  // permanently to the www address search engines index.
  // The MCP endpoint and /.well-known files answer on both, because some agents don't follow redirects.
  ...(pages ? {} : { async redirects() {
    return ["addmetsurfacetechnology.com", "addmetsurfacetechnolgy.com", "www.addmetsurfacetechnolgy.com"].map((host) => ({
      source: "/:path((?!\\.well-known/|mcp$|mcp/).*)", has: [{ type: "host" as const, value: host }],
      destination: "https://www.addmetsurfacetechnology.com/:path", permanent: true,
    }));
  } }),
  // Static hosts can't send custom headers, so they are only added on a server deployment.
  ...(pages ? {} : {
    async headers() {
      return [
        { source: "/(.*)", headers: securityHeaders },
        // The admin panel and API stay out of search results; public pages are not affected.
        { source: "/admin/:path*", headers: noindex },
        { source: "/api/:path*", headers: noindex },
        // Points AI agents at the site summary and the Markdown version of the home page.
        {
          source: "/",
          headers: [{ key: "Link", value: '</llms.txt>; rel="describedby"; type="text/plain", </index.md>; rel="alternate"; type="text/markdown"' }],
        },
        // Images in /public change only with a deploy: let browsers keep them for 30 days.
        {
          source: "/:dir(images|process|brand)/:file*",
          headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }],
        },
      ];
    },
  }),
};

export default nextConfig;
