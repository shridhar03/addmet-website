import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth/admin";
import { toCSV } from "@/lib/admin/csv";
import { logActivity } from "@/lib/audit";
import { enquiryWhere } from "@/lib/admin/enquiries";
import { query } from "@/lib/db/mysql";

export async function GET(req: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const cols = ["reference", "created_at", "status", "enquiry_type", "full_name", "company_name", "email", "phone", "interest", "quantity", "message", "source_page"];
  const { where, params } = enquiryWhere(sp);
  const rows = await query(`SELECT ${cols.join(",")} FROM enquiries ${where} ORDER BY created_at DESC LIMIT 10000`, params);
  await logActivity(admin.user.id, "export_csv", "enquiries", null, { rows: rows.length });
  return new NextResponse(toCSV(rows.map((r) => ({ ...r, created_at: r.created_at instanceof Date ? r.created_at.toISOString() : r.created_at })), cols), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="addmet-enquiries-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" },
  });
}
