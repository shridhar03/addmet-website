/**
 * Declarative config for the generic content editor. Only tables listed here
 * can be edited through the generic actions (whitelist).
 */
export type FieldType = "text" | "textarea" | "list" | "number" | "select" | "boolean" | "date" | "file" | "image" | "specs" | "json";
export type Field = {
  name: string; label: string; type: FieldType; required?: boolean; options?: string[]; help?: string; colSpan?: 2;
};
export type Resource = {
  key: string; table: string; label: string; singular: string; idField: "id" | "key";
  fields: Field[]; columns: string[]; orderBy: string; revalidate: string[]; description?: string;
};

const status: Field = { name: "status", label: "Status", type: "select", options: ["draft", "published", "archived"], required: true };

export const resources: Resource[] = [
  {
    key: "services", table: "services", label: "Surface treatments", singular: "treatment", idField: "id", orderBy: "sort_order",
    description: "Only treatments marked Verified AND Published are visible on the website.",
    revalidate: ["/", "/surface-treatments", "/industries", "/applications", "/technology"],
    columns: ["name", "status", "is_verified", "sort_order"],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "slug", label: "URL slug", type: "text", required: true, help: "lowercase-with-dashes" },
      { name: "short", label: "Short summary", type: "textarea", colSpan: 2 },
      { name: "overview", label: "Overview / process (one paragraph per line)", type: "list", colSpan: 2 },
      { name: "properties", label: "Key characteristics (one per line)", type: "list" },
      { name: "benefits", label: "Benefits (one per line)", type: "list" },
      { name: "applications", label: "Applications (one per line)", type: "list" },
      { name: "industry_slugs", label: "Related industry slugs (one per line)", type: "list" },
      { name: "specs", label: "Specifications", type: "specs", colSpan: 2 },
      { name: "images", label: "Images (JSON: [{\"src\":\"path\",\"alt\":\"…\"}])", type: "json", colSpan: 2 },
      status,
      { name: "is_verified", label: "Verified by ADD MET", type: "boolean" },
      { name: "sort_order", label: "Sort order", type: "number" },
    ],
  },
  {
    key: "industries", table: "industries", label: "Industries", singular: "industry", idField: "id", orderBy: "sort_order",
    revalidate: ["/", "/industries"], columns: ["name", "slug", "status", "sort_order"],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "slug", label: "Slug", type: "text", required: true },
      { name: "description", label: "Description", type: "textarea", colSpan: 2 },
      status, { name: "sort_order", label: "Sort order", type: "number" },
    ],
  },
  {
    key: "certifications", table: "certifications", label: "Certifications", singular: "certification", idField: "id", orderBy: "sort_order",
    revalidate: ["/certifications"], columns: ["name", "issuer", "valid_until", "status"],
    fields: [
      { name: "name", label: "Certificate name", type: "text", required: true },
      { name: "issuer", label: "Issuing body", type: "text" },
      { name: "certificate_number", label: "Certificate number", type: "text" },
      { name: "valid_until", label: "Valid until", type: "date" },
      { name: "image_path", label: "Certificate image", type: "image" },
      { name: "file_path", label: "Certificate PDF", type: "file" },
      status, { name: "sort_order", label: "Sort order", type: "number" },
    ],
  },
  {
    key: "documents", table: "documents", label: "Downloads", singular: "document", idField: "id", orderBy: "sort_order",
    revalidate: ["/resources", "/surface-treatments"], columns: ["title", "category", "status"],
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "category", label: "Category", type: "select", options: ["datasheet", "brochure", "certificate", "guide", "other"], required: true },
      { name: "description", label: "Description", type: "textarea", colSpan: 2 },
      { name: "file_path", label: "File", type: "file", required: true },
      status, { name: "sort_order", label: "Sort order", type: "number" },
    ],
  },
  {
    key: "gallery", table: "gallery_images", label: "Gallery", singular: "image", idField: "id", orderBy: "sort_order",
    revalidate: ["/applications"], columns: ["alt", "caption", "status"],
    fields: [
      { name: "storage_path", label: "Image", type: "image", required: true },
      { name: "alt", label: "Alt text (describe the image)", type: "text", required: true },
      { name: "caption", label: "Caption", type: "text" },
      status, { name: "sort_order", label: "Sort order", type: "number" },
    ],
  },
  {
    key: "content", table: "website_content", label: "Page content", singular: "content block", idField: "key", orderBy: "key",
    description: "Keys used by the site: about.intro (body + data.paragraphs), home.hero, technology.infrastructure, quality.process.",
    revalidate: ["/", "/about", "/technology", "/quality"], columns: ["key", "title"],
    fields: [
      { name: "key", label: "Key", type: "text", required: true, help: "e.g. technology.infrastructure" },
      { name: "title", label: "Title", type: "text" },
      { name: "body", label: "Body text", type: "textarea", colSpan: 2 },
      { name: "data", label: "Structured data (JSON)", type: "json", colSpan: 2 },
    ],
  },
  {
    key: "settings", table: "website_settings", label: "Contact & settings", singular: "setting", idField: "key", orderBy: "key",
    description: "contact → {\"phone\",\"email\",\"gstin\",\"addressLines\":[…]} is shown in the header, footer and contact page.",
    revalidate: ["/", "/contact"], columns: ["key", "is_public"],
    fields: [
      { name: "key", label: "Key", type: "text", required: true },
      { name: "value", label: "Value (JSON)", type: "json", required: true, colSpan: 2 },
      { name: "is_public", label: "Public", type: "boolean" },
    ],
  },
];

export const getResource = (key: string) => resources.find((r) => r.key === key);
