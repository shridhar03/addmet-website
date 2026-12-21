export const STATUSES = ["new", "contacted", "in_discussion", "quotation_sent", "converted", "closed"] as const;
export type EnquiryFilters = { q?: string; status?: string; type?: string; from?: string; to?: string; page?: string };

/** Builds a parameterised WHERE clause for the enquiry list, CSV export and counts. */
export function enquiryWhere(sp: EnquiryFilters): { where: string; params: string[] } {
  const parts: string[] = [], params: string[] = [];
  if (sp.status && (STATUSES as readonly string[]).includes(sp.status)) { parts.push("status = ?"); params.push(sp.status); }
  if (sp.type && /^[a-z]{1,20}$/.test(sp.type)) { parts.push("enquiry_type = ?"); params.push(sp.type); }
  if (sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from)) { parts.push("created_at >= ?"); params.push(`${sp.from} 00:00:00`); }
  if (sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to)) { parts.push("created_at <= ?"); params.push(`${sp.to} 23:59:59`); }
  const t = (sp.q ?? "").replace(/[%_\\]/g, " ").trim().slice(0, 80);
  if (t) {
    parts.push("(full_name LIKE ? OR company_name LIKE ? OR email LIKE ? OR phone LIKE ? OR reference LIKE ? OR interest LIKE ?)");
    params.push(...Array(6).fill(`%${t}%`));
  }
  return { where: parts.length ? `WHERE ${parts.join(" AND ")}` : "", params };
}
