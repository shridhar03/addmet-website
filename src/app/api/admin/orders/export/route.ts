import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth/admin";
import { toCSV } from "@/lib/admin/csv";
import { logActivity } from "@/lib/audit";

/** Downloads one order (?id=) as CSV line items, or all orders matching ?status= as a summary CSV. */
export async function GET(req: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const headers = (name: string) => ({ "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" });

  if (id) {
    const { data: o, error } = await admin.supabase.from("orders").select("*,order_items(*)").eq("id", id).maybeSingle();
    if (error || !o) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const b = o.billing_address, s = o.shipping_address;
    const rows = o.order_items.map((i: Record<string, unknown>) => ({
      order_number: o.order_number, order_date: o.created_at, status: o.status, email: o.email,
      billing_name: b.full_name, billing_gstin: b.gstin ?? "", billing_address: [b.line1, b.line2, b.city, b.state, b.postal_code].filter(Boolean).join(", "),
      shipping_name: s.full_name, shipping_address: [s.line1, s.line2, s.city, s.state, s.postal_code].filter(Boolean).join(", "), shipping_phone: s.phone,
      product: i.product_name, variant: i.variant_name ?? "", sku: i.sku ?? "", quantity: i.quantity,
      unit_price_inr: (Number(i.unit_price_paise) / 100).toFixed(2), gst_rate: i.gst_rate, line_total_inr: (Number(i.line_total_paise) / 100).toFixed(2),
      order_subtotal_inr: (o.subtotal_paise / 100).toFixed(2), order_gst_inr: (o.tax_paise / 100).toFixed(2), order_shipping_inr: (o.shipping_paise / 100).toFixed(2), order_total_inr: (o.total_paise / 100).toFixed(2),
    }));
    await logActivity(admin.supabase, admin.user.id, "download", "orders", id);
    return new NextResponse(toCSV(rows, Object.keys(rows[0] ?? { order_number: "" })), { headers: headers(`order-${o.order_number}.csv`) });
  }

  let q = admin.supabase.from("orders").select("order_number,created_at,status,email,subtotal_paise,tax_paise,shipping_paise,total_paise,paid_at").order("created_at", { ascending: false }).limit(10000);
  const status = url.searchParams.get("status");
  if (status) q = q.eq("status", status);
  const { data } = await q;
  await logActivity(admin.supabase, admin.user.id, "export_csv", "orders", null, { rows: data?.length ?? 0 });
  return new NextResponse(toCSV(data ?? [], ["order_number", "created_at", "status", "email", "subtotal_paise", "tax_paise", "shipping_paise", "total_paise", "paid_at"]), { headers: headers("addmet-orders.csv") });
}
