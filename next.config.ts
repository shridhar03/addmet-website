import type { NextConfig } from "next";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

// GitHub Pages build (npm run build:pages): a fully static export served from
// https://<user>.github.io/addmet-website, without API routes or the admin panel.
const pages = process.env.GITHUB_PAGES === "true";
const basePath = pages ? process.env.PAGES_BASE_PATH ?? "/addmet-website" : "";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_STATIC_EXPORT: pages ? "1" : "" },
  ...(pages ? { output: "export" as const, basePath, trailingSlash: true } : {}),
  images: {
    unoptimized: pages,
    formats: ["image/avif", "image/webp"],
    remotePatterns: supabaseHost
      ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }]
      : [],
  },
  experimental: { optimizePackageImports: ["lucide-react", "@react-three/drei"] },
  // Static hosts can't send custom headers, so they are only added on a server deployment.
  ...(pages ? {} : { async headers() { return [{ source: "/(.*)", headers: securityHeaders }]; } }),
};

export default nextConfig;
