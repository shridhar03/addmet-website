import { z } from "zod";
import { checkEmail } from "./contact.ts";

/** Requests a person can make about their own data (DPDP Act 2023, sections 6 and 11–14). */
export const PRIVACY_REQUEST_TYPES = {
  withdraw: "Withdraw my consent and delete my data",
  access: "Tell me what data you hold about me",
  correct: "Correct or update my data",
  erase: "Delete my data",
  nominate: "Nominate someone to act for me",
  grievance: "Make a complaint about how my data was handled",
} as const;
export type PrivacyRequestType = keyof typeof PRIVACY_REQUEST_TYPES;

/**
 * Reply time promised in the privacy notice. The SPDI Rules 2011 (in force until 13 May 2027) allow one month
 * for grievances; the DPDP Rules 2025 allow at most 90 days after that. 30 days satisfies both.
 */
export const PRIVACY_REPLY_DAYS = 30;

/** Enquiries that did not become a job are due for deletion this long after the last activity on them. */
export const ENQUIRY_RETENTION_MONTHS = 24;

export const privacyRequestSchema = z.object({
  requestType: z.enum(Object.keys(PRIVACY_REQUEST_TYPES) as [PrivacyRequestType, ...PrivacyRequestType[]], { error: "Please choose what you would like us to do" }),
  fullName: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.string().transform((v, ctx) => {
    const r = checkEmail(v);
    if (!r.ok) { ctx.addIssue({ code: "custom", message: r.error }); return z.NEVER; }
    return r.value;
  }),
  enquiryReference: z.string().trim().max(20).regex(/^[A-Za-z0-9-]*$/, "Use the reference as shown, e.g. ENQ-1A2B3C4D").optional().or(z.literal("")),
  details: z.string().trim().max(3000).optional().or(z.literal("")),
  website: z.string().optional(), // honeypot, must stay empty
}).superRefine((d, ctx) => {
  if (["correct", "nominate", "grievance"].includes(d.requestType) && (d.details ?? "").length < 10) {
    ctx.addIssue({ code: "custom", path: ["details"], message: "Please add a few details (10+ characters)" });
  }
});
