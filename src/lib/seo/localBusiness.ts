import { company } from "@/content/company";
import { profiles } from "@/content/profiles";
import { serviceArea, serviceAreaRegions, treatmentSeo } from "@/content/seo";
import { absUrl, siteUrl } from "@/lib/env";

/** Stable id so every page's structured data refers to the same business. */
export const businessId = `${absUrl("/")}#business`;

type Contact = { email: string; phone: string; gstin?: string | null };
type ServiceRef = { slug: string; name: string; short: string };

/**
 * schema.org LocalBusiness for Google: name, address, phone, area served and
 * the list of services. Keep it identical to the Google Business Profile
 * (same name, address and phone) so Google links the two.
 */
export function localBusinessLd(contact: Contact, services: ServiceRef[]) {
  return {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "ProfessionalService"],
    "@id": businessId,
    name: company.name,
    alternateName: ["AddMet Surface Technology", "ADD MET", "AddMet India"],
    description:
      "Chemical (electroless) nickel plating and advanced surface coatings at MIDC Shiroli, Kolhapur: nickel PTFE, black electroless nickel, ENLUBE, nickel carbide, nickel silicon dioxide, stainless steel passivation and mechanical surface treatment.",
    url: absUrl("/"),
    sameAs: profiles,
    logo: `${siteUrl}/brand/addmet-logo.svg`,
    image: `${siteUrl}/images/mould-cavity-coated.webp`,
    email: contact.email,
    telephone: contact.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: `${company.address.line1}, ${company.address.locality}`,
      addressLocality: company.address.city,
      addressRegion: company.address.region,
      postalCode: company.address.postalCode,
      addressCountry: company.address.country,
    },
    areaServed: [
      ...serviceArea.map((name) => ({ "@type": "City", name })),
      ...serviceAreaRegions.map((name) => ({ "@type": name === "India" ? "Country" : "State", name })),
    ],
    knowsAbout: services.map((s) => treatmentSeo[s.slug]?.serviceType ?? s.name),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Surface treatment services",
      itemListElement: services.map((s) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: s.name, description: s.short, url: absUrl(`/surface-treatments/${s.slug}`) },
      })),
    },
    contactPoint: {
      "@type": "ContactPoint",
      telephone: contact.phone,
      email: contact.email,
      contactType: "sales",
      areaServed: "IN",
    },
    taxID: contact.gstin ?? undefined,
  };
}

/** schema.org WebSite node for the site itself, published by the business above. */
export function websiteLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${absUrl("/")}#website`,
    name: company.name,
    url: absUrl("/"),
    inLanguage: "en-IN",
    publisher: { "@id": businessId },
  };
}
