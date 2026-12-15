export const STATUSES = ["new", "contacted", "in_discussion", "quotation_sent", "converted", "closed"] as const;
export type EnquiryFilters = { q?: string; status?: string; type?: string; from?: string; to?: string; page?: string };

export function applyEnquiryFilters<T>(q: T, sp: EnquiryFilters): T {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let r: any = q;
  if (sp.status && (STATUSES as readonly string[]).includes(sp.status)) r = r.eq("status", sp.status);
  if (sp.type) r = r.eq("enquiry_type", sp.type);
  if (sp.from) r = r.gte("created_at", sp.from);
  if (sp.to) r = r.lte("created_at", `${sp.to}T23:59:59`);
  if (sp.q) {
    const t = sp.q.replace(/[%_,()]/g, " ").trim().slice(0, 80);
    if (t) r = r.or(`full_name.ilike.%${t}%,company_name.ilike.%${t}%,email.ilike.%${t}%,phone.ilike.%${t}%,reference.ilike.%${t}%,interest.ilike.%${t}%`);
  }
  return r;
}

