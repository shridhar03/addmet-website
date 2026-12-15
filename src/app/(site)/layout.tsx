import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartProvider } from "@/components/shop/CartProvider";
import { getContact, getServices } from "@/lib/data/public";
import { company } from "@/content/company";
import { siteUrl } from "@/lib/env";
import { catalog } from "@/content/catalog";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [services, contact] = await Promise.all([getServices(), getContact()]);
  const products = catalog.map((p) => ({ slug: p.slug, name: p.name.replace(/ \(Electroless Nickel\)/, "") }));
  const nav = services.map((s) => ({ slug: s.slug, name: s.name.replace(/ \(Electroless Nickel\)/, "") }));
  const orgLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: company.name,
    url: siteUrl,
    logo: `${siteUrl}/brand/addmet-logo.svg`,
    email: contact.email,
    telephone: contact.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: company.address.line1,
      addressLocality: `${company.address.locality}, ${company.address.city}`,
      addressRegion: company.address.region,
      postalCode: company.address.postalCode,
      addressCountry: company.address.country,
    },
    taxID: contact.gstin,
  };
  return (
    <CartProvider>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd).replace(/</g, "\\u003c") }} />
      <Header treatments={nav} products={products} />
      <main id="main">{children}</main>
      <Footer products={products} contact={contact} />
    </CartProvider>
  );
}
