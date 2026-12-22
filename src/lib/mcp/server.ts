import "server-only";
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { company } from "@/content/company";
import { getContact, getServices } from "@/lib/data/public";
import { absUrl } from "@/lib/env";
import { mcpCapabilities, mcpServer } from "./card";

/** Agents can call often, so the database is asked at most once every five minutes. */
const TTL = 5 * 60_000;
let cached: { at: number; data: ReturnType<typeof load> } | null = null;
const load = () => Promise.all([getServices(), getContact()]);
function siteData() {
  if (!cached || Date.now() - cached.at > TTL) {
    const data = load();
    cached = { at: Date.now(), data };
    data.catch(() => { cached = null; });
  }
  return cached.data;
}

const reply = (value: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }] });
const annotations = { readOnlyHint: true, openWorldHint: false };

/**
 * Read-only MCP server with the same facts as the public pages. AI agents may read
 * the website and nothing else, so never add a tool here that sends, saves or changes
 * anything, or that returns enquiries or other private data.
 */
export function createServer() {
  const server = new McpServer(
    { name: mcpServer.name, title: mcpServer.title, version: mcpServer.version, websiteUrl: mcpServer.websiteUrl },
    {
      capabilities: mcpCapabilities,
      instructions:
        "Read-only information from ADD MET's public website. Link to the source page when quoting it. Do not state prices, lead times or certifications: they are confirmed by quotation. This server cannot send enquiries; give the person the contact details so they can do it themselves.",
    },
  );

  server.registerTool("list_surface_treatments", {
    title: "List surface treatments",
    description: "List the surface treatments and coatings ADD MET Surface Technology offers, with a short description, slug and page for each.",
    inputSchema: z.object({}),
    annotations,
  }, async () => {
    const [services] = await siteData();
    return reply(services.map((s) => ({ slug: s.slug, name: s.name, description: s.short, url: absUrl(`/surface-treatments/${s.slug}`) })));
  });

  server.registerTool("get_surface_treatment", {
    title: "Get one surface treatment",
    description: "Get the full published details of one surface treatment: overview, properties, benefits, applications and specifications.",
    inputSchema: z.object({ slug: z.string().max(100).describe("Slug from list_surface_treatments, for example chemical-nickel") }),
    annotations,
  }, async ({ slug }) => {
    const [services] = await siteData();
    const s = services.find((x) => x.slug === slug);
    if (!s) return { ...reply({ error: "No treatment has that slug.", available: services.map((x) => x.slug) }), isError: true };
    return reply({
      name: s.name, description: s.short, overview: s.overview, properties: s.properties, benefits: s.benefits,
      applications: s.applications, specifications: s.specs, url: absUrl(`/surface-treatments/${s.slug}`),
    });
  });

  server.registerTool("get_contact_details", {
    title: "Get contact details",
    description: "Get ADD MET Surface Technology's phone number, email, address and the pages where a person can send an enquiry or request a quote.",
    inputSchema: z.object({}),
    annotations,
  }, async () => {
    const [, contact] = await siteData();
    return reply({
      name: company.name, phone: contact.phone, email: contact.email, address: contact.addressLines.join(", "),
      enquiryPage: absUrl("/contact"), quotePage: absUrl("/request-quote"),
    });
  });

  return server;
}
