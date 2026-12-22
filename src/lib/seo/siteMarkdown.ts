import "server-only";
import { company, about } from "@/content/company";
import { absUrl } from "@/lib/env";
import { getContact, getIndustries, getServices } from "@/lib/data/public";

/**
 * A plain Markdown summary of the business and its key pages, for AI assistants and agents.
 * Served as /llms.txt (https://llmstxt.org) and, for requests that ask for text/markdown,
 * as the Markdown version of the home page.
 */
export async function siteMarkdown(): Promise<string> {
  const [services, industries, contact] = await Promise.all([getServices(), getIndustries(), getContact()]);
  const link = (title: string, path: string, note?: string) => `- [${title}](${absUrl(path)})${note ? `: ${note}` : ""}`;
  const a = company.address;
  return [
    `# ${company.name}`,
    "",
    `> ${about.intro} Chemical (electroless) nickel plating and advanced surface coatings for precision metal parts, at ${a.line1}, ${a.locality}, ${a.city}, ${a.region} ${a.postalCode}, India.`,
    "",
    about.paragraphs.join(" "),
    "",
    "## Contact",
    "",
    `- Phone: ${contact.phone}`,
    `- Email: ${contact.email}`,
    `- Address: ${a.line1}, ${a.locality}, ${a.city}, ${a.region} ${a.postalCode}, India`,
    link("Contact form", "/contact", "send an enquiry"),
    link("Request a quote", "/request-quote", "quotation request with drawings or photos"),
    "",
    "## Surface treatments",
    "",
    ...services.map((s) => link(s.name, `/surface-treatments/${s.slug}`, s.short)),
    "",
    "## Industries served",
    "",
    ...industries.map((i) => `- ${i.name}`),
    "",
    "## Company",
    "",
    link("About ADD MET", "/about"),
    link("Technology", "/technology"),
    link("Quality", "/quality"),
    link("Certifications", "/certifications"),
    link("Applications", "/applications"),
    link("Products", "/products", "treatments as catalogue items"),
    "",
    "## Optional",
    "",
    link("Resources", "/resources"),
    link("Privacy policy", "/privacy-policy"),
    link("Terms", "/terms"),
    link("Sitemap", "/sitemap.xml"),
    "",
  ].join("\n");
}
