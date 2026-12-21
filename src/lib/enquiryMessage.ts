import { company } from "@/content/company";

/** Requirement fields asked on quote / product enquiries (all optional). */
export const REQUIREMENT_FIELDS = [
  { name: "material", label: "Base material" },
  { name: "partSize", label: "Part size / dimensions" },
  { name: "thickness", label: "Required coating thickness" },
  { name: "purpose", label: "Main requirement" },
  { name: "quantity", label: "Quantity / batch size" },
  { name: "neededBy", label: "Needed by" },
] as const;

export const MATERIALS = ["Mild steel", "Alloy / tool steel", "Stainless steel", "Cast iron", "Aluminium", "Copper / brass", "Other / not sure"];
export const PURPOSES = ["Corrosion resistance", "Wear resistance / hardness", "Lubricity / low friction", "Non-stick / mould release", "Uniform coating on complex shapes", "Not sure — need advice"];

type Get = (k: string) => string;

/** One plain-text message with every detail the customer entered, for WhatsApp and email. */
export function buildEnquiryText(get: Get, type: string, reference?: string) {
  const subject = `${type === "general" ? "Enquiry" : "Quotation request"}${get("interest") ? ` – ${get("interest")}` : ""}`;
  const lines = [
    `*${subject}*${reference ? ` (ref. ${reference})` : ""}`,
    "",
    `Name: ${get("fullName")}`,
    ...(get("companyName") ? [`Company: ${get("companyName")}`] : []),
    `Mobile: ${get("phone")}`,
    `Email: ${get("email")}`,
    ...(get("interest") ? [`Product / service: ${get("interest")}`] : []),
  ];
  const req = REQUIREMENT_FIELDS.filter((f) => get(f.name)).map((f) => `• ${f.label}: ${get(f.name)}`);
  if (req.length) lines.push("", "*Requirement*", ...req);
  if (get("message")) lines.push("", "*Details*", get("message"));
  if (get("hasAttachment")) lines.push("", "(I will attach the drawing / photo here.)");
  const body = lines.join("\n");
  const waNumber = company.phone.replace(/[^0-9]/g, "");
  const plain = body.replace(/\*/g, "");
  return {
    subject,
    /** The exact text that will be typed into WhatsApp (with *bold* markers). */
    body,
    whatsapp: `https://wa.me/${waNumber}?text=${encodeURIComponent(body)}`,
    mail: `mailto:${company.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(plain)}`,
  };
}

/** Bump when the consent notice wording changes (stored with each enquiry, as DPDP Rules require proof of consent). */
export const CONSENT_VERSION = "2026-12-16";
