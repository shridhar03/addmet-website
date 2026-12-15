import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth/admin";
import { toCSV } from "@/lib/admin/csv";
import { logActivity } from "@/lib/audit";
import { applyEnquiryFilters } from "@/lib/admin/enquiries";

export async function GET(req: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const cols = ["reference", "created_at", "status", "enquiry_type", "full_name", "company_name", "email", "phone", "interest", "quantity", "message", "source_page"];
  const { data, error } = await applyEnquiryFilters(admin.supabase.from("enquiries").select(cols.join(",")), sp).order("created_at", { ascending: false }).limit(10000);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await logActivity(admin.supabase, admin.user.id, "export_csv", "enquiries", null, { rows: data?.length ?? 0 });
  return new NextResponse(toCSV((data ?? []) as unknown as Record<string, unknown>[], cols), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="addmet-enquiries-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" },
  });
}
