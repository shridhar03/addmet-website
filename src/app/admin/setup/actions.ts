"use server";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { exec, one } from "@/lib/db/mysql";
import { hashPassword, MIN_PASSWORD_LENGTH } from "@/lib/auth/password";
import { logActivity } from "@/lib/audit";

export type SetupState = { error?: string; email?: string } | null;

/** True only while no admin exists AND the token matches SETUP_TOKEN. */
export async function setupAllowed(token: string | undefined): Promise<boolean> {
  const expected = process.env.SETUP_TOKEN;
  if (!expected || expected.length < 24 || !token) return false;
  const a = Buffer.from(token), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  const r = await one<{ n: number }>("SELECT COUNT(*) AS n FROM admin_users");
  return Number(r?.n) === 0;
}

export async function createFirstAdmin(token: string, _prev: SetupState, fd: FormData): Promise<SetupState> {
  if (!(await setupAllowed(token))) return { error: "Setup is closed. Sign in at /admin/login." };
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const pw = String(fd.get("password") || ""), again = String(fd.get("again") || "");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 190) return { error: "Enter a valid email address.", email };
  if (pw.length < MIN_PASSWORD_LENGTH) return { error: `Use a password of at least ${MIN_PASSWORD_LENGTH} characters.`, email };
  if (pw.length > 200) return { error: "That password is too long.", email };
  if (pw !== again) return { error: "The two passwords don't match.", email };
  const id = randomUUID();
  // Insert only if still no admin (guards against two people racing the same link).
  const r = await exec("INSERT INTO admin_users (id, email, password_hash) SELECT ?, ?, ? FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM admin_users)",
    [id, email, await hashPassword(pw)]);
  if (r.affectedRows !== 1) return { error: "Setup is closed. Sign in at /admin/login." };
  await logActivity(id, "admin_created", "admin_users", id);
  redirect("/admin/login?setup=1");
}
