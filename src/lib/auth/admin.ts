import "server-only";
import { redirect } from "next/navigation";
import { isDbConfigured } from "@/lib/db/mysql";
import { getSession, type Session } from "./session";

export type AdminContext = { user: { id: string; email: string }; session: Session };

/**
 * Server-side authorization for every admin page, action and route.
 * Middleware only redirects for convenience; THIS is the security check.
 * Only a session that passed BOTH the password and the 6-digit code (aal 2) counts.
 */
export async function getAdmin(): Promise<AdminContext | null> {
  if (!isDbConfigured) return null;
  const s = await getSession();
  if (!s || s.aal !== 2) return null;
  return { user: { id: s.admin_id, email: s.email }, session: s };
}

export async function requireAdmin(): Promise<AdminContext> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

/** For server actions / route handlers: throw instead of redirect. */
export async function assertAdmin(): Promise<AdminContext> {
  const admin = await getAdmin();
  if (!admin) throw new Error("Unauthorized");
  return admin;
}
