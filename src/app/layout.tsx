import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./globals.css";
import { siteUrl } from "@/lib/env";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "ADD MET Surface Technology | Chemical Nickel & Advanced Coatings, Kolhapur", template: "%s | ADD MET Surface Technology" },
  description:
    "ADD MET Surface Technology, Kolhapur: chemical (electroless) nickel, ENLUBE, nickel carbide, nickel silicon dioxide coatings, stainless steel passivation and mechanical surface treatment for precision metal components.",
  applicationName: "ADD MET Surface Technology",
  formatDetection: { telephone: false },
  keywords: [
    "electroless nickel plating Kolhapur", "chemical nickel plating", "nickel PTFE coating", "surface treatment Kolhapur",
    "MIDC Shiroli coating", "SS passivation Kolhapur", "mould coating Maharashtra",
  ],
  // Paste the code from Google Search Console (HTML tag method) into NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION.
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } : undefined,
};

export const viewport: Viewport = { themeColor: "#071426", colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        {/* Goo filter for the liquid "venom" buttons */}
        <svg aria-hidden width="0" height="0" className="absolute">
          <filter id="venom-goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" />
          </filter>
        </svg>
        {children}
      </body>
    </html>
  );
}
