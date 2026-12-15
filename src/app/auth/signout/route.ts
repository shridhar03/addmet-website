import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const to = new URL(req.url).searchParams.get("to") === "admin" ? "/admin/login" : "/";
  return NextResponse.redirect(new URL(to, req.url), { status: 303 });
}
