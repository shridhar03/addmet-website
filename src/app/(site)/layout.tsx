import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { getContact, getServices } from "@/lib/data/public";
import { localBusinessLd, websiteLd } from "@/lib/seo/localBusiness";
import { WebMcpTools } from "@/components/agents/WebMcpTools";
import { toCatalog } from "@/content/catalog";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [services, contact] = await Promise.all([getServices(), getContact()]);
  const products = toCatalog(services).map((p) => ({ slug: p.slug, name: p.name.replace(/ \(Electroless Nickel\)/, "") }));
  const nav = services.map((s) => ({ slug: s.slug, name: s.name.replace(/ \(Electroless Nickel\)/, "") }));
  const orgLd = [localBusinessLd(contact, services), websiteLd()];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd).replace(/</g, "\\u003c") }} />
      <WebMcpTools
        services={services.map((s) => ({ slug: s.slug, name: s.name, short: s.short }))}
        contact={{ phone: contact.phone, email: contact.email }}
      />
      <Header treatments={nav} products={products} />
      <main id="main">{children}</main>
      <Footer products={products} contact={contact} />
    </>
  );
}
