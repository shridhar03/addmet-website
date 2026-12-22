import { Suspense } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MotionObserver } from "@/components/motion/MotionObserver";
import { getContact, getServices } from "@/lib/data/public";
import { localBusinessLd } from "@/lib/seo/localBusiness";
import { toCatalog } from "@/content/catalog";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [services, contact] = await Promise.all([getServices(), getContact()]);
  const products = toCatalog(services).map((p) => ({ slug: p.slug, name: p.name.replace(/ \(Electroless Nickel\)/, "") }));
  const nav = services.map((s) => ({ slug: s.slug, name: s.name.replace(/ \(Electroless Nickel\)/, "") }));
  const orgLd = localBusinessLd(contact, services);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd).replace(/</g, "\\u003c") }} />
      {/* The Suspense boundaries let React wake each part up separately, in short steps. */}
      <Suspense><Header treatments={nav} products={products} /></Suspense>
      <main id="main">{children}</main>
      <MotionObserver />
      <Suspense><Footer products={products} contact={contact} /></Suspense>
    </>
  );
}
