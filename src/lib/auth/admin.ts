import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

/**
 * Server-side authorization for every admin page, action and route.
 * Middleware only redirects for UX; THIS is the security check.
 */
export async function getAdmin() {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser(); // verifies JWT with Supabase Auth
  if (!user) return null;
  // is_admin() is true only for an admin whose session passed two-factor authentication (aal2).
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) return null;
  return { user, supabase };
}

export async function requireAdmin() {
  const admin = await getAdmin();
  // Not signed in, or signed in without the 2FA code: the login page picks up at the right step.
  if (!admin) redirect("/admin/login");
  return admin;
}

/** For server actions / route handlers: throw instead of redirect. */
export async function assertAdmin() {
  const admin = await getAdmin();
  if (!admin) throw new Error("Unauthorized");
  return admin;
}
