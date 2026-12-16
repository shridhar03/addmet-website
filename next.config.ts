import type { NextConfig } from "next";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

// Content-Security-Policy: only our own scripts (plus Razorpay checkout), images from our
// storage, no framing, no plugins. 'unsafe-inline' is needed for Next.js's inline bootstrap
// scripts; 'unsafe-eval' only in development (React refresh).
const supabaseOrigin = supabaseHost ? `https://${supabaseHost}` : "";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://checkout.razorpay.com${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseOrigin}`.trim(),
  "font-src 'self' data:",
  `connect-src 'self' ${supabaseOrigin} ${supabaseOrigin.replace("https://", "wss://")} https://api.razorpay.com https://lumberjack.razorpay.com`.replace(/\s+/g, " ").trim(),
  "frame-src https://api.razorpay.com https://checkout.razorpay.com",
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
