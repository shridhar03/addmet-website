import { z } from "zod";
import { checkEmail, checkMobile } from "./contact.ts";

const phone = z
  .string()
  .trim()
  .max(30)
  .regex(/^[+0-9 ()-]{7,30}$/, "Enter a valid phone number");

export const enquirySchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your name").max(120),
  companyName: z.string().trim().max(160).optional().or(z.literal("")),
  email: z.string().transform((v, ctx) => {
    const r = checkEmail(v);
    if (!r.ok) { ctx.addIssue({ code: "custom", message: r.error }); return z.NEVER; }
    return r.value;
  }),
  phone: z.string().transform((v, ctx) => {
    const r = checkMobile(v);
    if (!r.ok) { ctx.addIssue({ code: "custom", message: r.error }); return z.NEVER; }
    return r.value;
  }),
  interest: z.string().trim().max(200).optional().or(z.literal("")),
  enquiryType: z.enum(["general", "quote", "service", "product"]).default("general"),
  quantity: z.string().trim().max(120).optional().or(z.literal("")),
  material: z.string().trim().max(80).optional().or(z.literal("")),
  partSize: z.string().trim().max(120).optional().or(z.literal("")),
  thickness: z.string().trim().max(80).optional().or(z.literal("")),
  purpose: z.string().trim().max(120).optional().or(z.literal("")),
  neededBy: z.string().trim().max(40).optional().or(z.literal("")),
  // DPDP Act 2023: processing needs free, specific, informed consent (an unticked box the person ticks).
  consent: z.literal("yes", { error: "Please agree so we can use your details to reply" }),
  consentVersion: z.string().trim().max(40).optional(),
  message: z.string().trim().min(10, "Please add a few more details (10+ characters)").max(5000),
  sourcePage: z.string().trim().max(300).optional(),
  // anti-spam
  website: z.string().max(0, "Spam detected").optional().or(z.literal("")), // honeypot, must stay empty
  startedAt: z.coerce.number().int().optional(),
});
export type EnquiryInput = z.infer<typeof enquirySchema>;

export const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;
export const ATTACHMENT_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Check real file signatures, not just the browser-supplied MIME type. */
export function sniffFileType(bytes: Uint8Array): string | null {
  const b = bytes;
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return "application/pdf";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45) return "image/webp";
  return null;
}

const address = z.object({
  fullName: z.string().trim().min(2).max(120),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional().or(z.literal("")),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit PIN code"),
  phone: phone,
});

export const checkoutSchema = z.object({
  idempotencyKey: z.string().uuid(),
  customer: z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().toLowerCase().email().max(200),
    phone,
    companyName: z.string().trim().max(160).optional().or(z.literal("")),
    gstin: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[0-9A-Z]{15}$/, "GSTIN must be 15 characters")
      .optional()
      .or(z.literal("")),
  }),
  billing: address,
  shippingSameAsBilling: z.boolean(),
  shipping: address.optional(),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variantId: z.string().uuid().nullable().optional(),
        quantity: z.number().int().min(1).max(999),
      }),
    )
    .min(1)
    .max(50),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const verifyPaymentSchema = z.object({
  orderId: z.string().uuid(),
  razorpay_order_id: z.string().min(5).max(100),
  razorpay_payment_id: z.string().min(5).max(100),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/),
});

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
