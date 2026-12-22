"use client";
import { useEffect } from "react";
import { company } from "@/content/company";
import { withBase } from "@/lib/basePath";

type Service = { slug: string; name: string; short: string };
type Tool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: { readOnlyHint?: boolean };
  execute: (input: Record<string, unknown>) => Promise<{ content: { type: "text"; text: string }[] }>;
};
type ModelContext = { registerTool: (tool: Tool) => unknown; unregisterTool?: (name: string) => void };

/**
 * WebMCP (https://webmachinelearning.github.io/webmcp/): read-only tools that an AI agent in the
 * visitor's browser can call to learn what ADD MET offers and how to reach them.
 * Nothing is sent or submitted: enquiries still go through the forms, filled in by a person.
 * Does nothing in browsers without navigator.modelContext.
 */
export function WebMcpTools({ services, contact }: { services: Service[]; contact: { phone: string; email: string } }) {
  useEffect(() => {
    const mc = (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
    if (!mc?.registerTool) return;
    const url = (path: string) => new URL(withBase(path), window.location.origin).href;
    const text = (value: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }] });
    const a = company.address;

    const tools: Tool[] = [
      {
        name: "list_surface_treatments",
        description: "List the surface treatments and coatings ADD MET Surface Technology offers, with a short description and the page for each.",
        inputSchema: { type: "object", properties: {} },
        annotations: { readOnlyHint: true },
        execute: async () => text(services.map((s) => ({ name: s.name, description: s.short, url: url(`/surface-treatments/${s.slug}`) }))),
      },
      {
        name: "get_contact_details",
        description: "Get ADD MET Surface Technology's phone number, email, address and the pages for sending an enquiry or requesting a quote.",
        inputSchema: { type: "object", properties: {} },
        annotations: { readOnlyHint: true },
        execute: async () => text({
          name: company.name,
          phone: contact.phone,
          email: contact.email,
          address: `${a.line1}, ${a.locality}, ${a.city}, ${a.region} ${a.postalCode}, India`,
          enquiryForm: url("/contact"),
          quoteForm: url("/request-quote"),
        }),
      },
    ];

    const registered: string[] = [];
    for (const t of tools) {
      try { mc.registerTool(t); registered.push(t.name); } catch { /* already registered or unsupported */ }
    }
    return () => registered.forEach((n) => { try { mc.unregisterTool?.(n); } catch {} });
  }, [services, contact]);

  return null;
}
