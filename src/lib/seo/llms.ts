import { about, company } from "@/content/company";
import { faqs, serviceArea, treatmentSeo } from "@/content/seo";
import type { Treatment } from "@/content/treatments";
import { absUrl } from "@/lib/env";
import type { ContactInfo } from "@/lib/data/public";

/** Plain-language rules for AI agents. robots.txt, sign-in and the enquiry API back them up. */
const policy = [
  "## Rules for AI agents",
  "",
  "- Allowed: reading and quoting the public pages of this website, with a link to the source page.",
  "- Not allowed: submitting forms, sending enquiries, signing in, uploading files, or opening anything under /admin or /api.",
  "- To contact ADD MET, give the person the phone number, email address or contact page so they can do it themselves.",
  "- Do not state prices, lead times or certifications. They are not published here and are confirmed by quotation.",
].join("\n");

const head = (contact: ContactInfo) => [
  `# ${company.name}`,
  "",
  `> ${about.intro} Based at MIDC Shiroli, Kolhapur, Maharashtra, India. Services include electroless (chemical) nickel plating, nickel PTFE, black electroless nickel, nickel carbide and nickel silicon dioxide coatings, stainless steel passivation and mechanical surface treatment.`,
  "",
  `- Address: ${contact.addressLines.join(", ")}`,
  `- Phone and WhatsApp: ${contact.phone}`,
  `- Email: ${contact.email}`,
  `- Area served: ${serviceArea.join(", ")}`,
].join("\n");

const link = (title: string, path: string, note: string) => `- [${title}](${absUrl(path)}): ${note}`;

export function llmsTxt(services: Treatment[], contact: ContactInfo, industries: { name: string }[]) {
  return [
    head(contact),
    policy,
    ["## Surface treatments", "", ...services.map((s) => link(s.name, `/surface-treatments/${s.slug}`, s.short))].join("\n"),
    ["## Industries served", "", ...industries.map((i) => `- ${i.name}`)].join("\n"),
    ["## Company", "",
      link("About", "/about", "who ADD MET is and what its coatings do"),
      link("Industries", "/industries", "sectors the coatings are used in"),
      link("Applications", "/applications", "components and uses for each treatment"),
      link("Technology", "/technology", "deposition processes"),
      link("Quality", "/quality", "thickness, precision and structure of the deposits"),
      link("Contact", "/contact", "address, phone, email and enquiry form for people"),
      link("Request a quote", "/request-quote", "quotation form for people"),
    ].join("\n"),
    ["## Optional", "",
      link("Full text", "/llms-full.txt", "every treatment with properties, benefits, applications and specifications"),
      ...(process.env.NEXT_PUBLIC_STATIC_EXPORT === "1" ? [] : [link("MCP server", "/mcp", "read-only endpoint with the same treatment and contact information, no sign-in")]),
      link("Privacy policy", "/privacy-policy", "how personal data is handled"),
      link("Privacy request", "/privacy-request", "form for people to withdraw consent, or see, correct or delete their data"),
      link("Terms", "/terms", "terms of use"),
    ].join("\n"),
  ].join("\n\n") + "\n";
}

const list = (title: string, items: string[]) => (items.length ? [`### ${title}`, "", ...items.map((i) => `- ${i}`)].join("\n") : "");

export function llmsFullTxt(services: Treatment[], contact: ContactInfo) {
  return [
    head(contact),
    policy,
    `## About\n\n${about.paragraphs.join("\n\n")}`,
    ...services.map((s) => [
      `## ${s.name}`,
      `Source: ${absUrl(`/surface-treatments/${s.slug}`)}`,
      treatmentSeo[s.slug] ? `Service type: ${treatmentSeo[s.slug].serviceType}` : "",
      s.short,
      ...s.overview,
      list("Properties", s.properties),
      list("Benefits", s.benefits),
      list("Applications", s.applications),
      list("Specifications", s.specs.map((r) => `${r.label}: ${r.value}`)),
    ].filter(Boolean).join("\n\n")),
    `## Common questions\n\n${faqs.map((f) => `### ${f.q}\n\n${f.a}`).join("\n\n")}`,
  ].join("\n\n") + "\n";
}

export const textResponse = (body: string) => new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
