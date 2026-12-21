"use server";
import { headers } from "next/headers";
import { exec, isDbConfigured, one } from "@/lib/db/mysql";
import { dummyHash, verifyPassword } from "@/lib/auth/password";
import { checkCode, enrollmentFor, listFactors, startEnrollment, type Enrollment } from "@/lib/auth/mfa";
import { endSession, getSession, startSession, upgradeSession } from "@/lib/auth/session";
import { clientIp, hashIp } from "@/lib/rate-limit";
import { logActivity } from "@/lib/audit";

export type LoginState =
  | { step: "password"; error?: string; email?: string }
  | { step: "mfa-verify"; error?: string }
  | { step: "mfa-enroll"; enrollment: Enrollment; error?: string }
  | { step: "done" };

const MAX_FAILS = 5, LOCK_MINUTES = 15, IP_MAX = 20;
const TOO_MANY = `Too many attempts. Please wait ${LOCK_MINUTES} minutes and try again.`;

type AdminRow = { id: string; email: string; password_hash: string; failed_attempts: number; locked: number };

export async function signInWithPassword(_prev: LoginState, fd: FormData): Promise<LoginState> {
  if (!isDbConfigured) return { step: "password", error: "The database is not configured yet." };
  const email = String(fd.get("email") || "").trim().toLowerCase().slice(0, 190);
  const password = String(fd.get("password") || "").slice(0, 200);
  const ip = hashIp(clientIp(await headers()));

  const recent = await one<{ n: number }>("SELECT COUNT(*) AS n FROM login_attempts WHERE ip_hash = ? AND created_at > UTC_TIMESTAMP() - INTERVAL ? MINUTE", [ip, LOCK_MINUTES]);
  if (Number(recent?.n) >= IP_MAX) return { step: "password", error: TOO_MANY };

  const u = await one<AdminRow>(
    "SELECT id, email, password_hash, failed_attempts, (locked_until IS NOT NULL AND locked_until > UTC_TIMESTAMP()) AS locked FROM admin_users WHERE email = ?", [email]);
  const ok = await verifyPassword(password, u?.password_hash ?? (await dummyHash()));

  if (u && Number(u.locked)) return { step: "password", error: TOO_MANY, email };
  if (!u || !ok) {
    await exec("INSERT INTO login_attempts (ip_hash) VALUES (?)", [ip]);
    if (u) {
      const fails = u.failed_attempts + 1;
      await exec(
        fails >= MAX_FAILS
          ? "UPDATE admin_users SET failed_attempts = 0, locked_until = UTC_TIMESTAMP() + INTERVAL 15 MINUTE WHERE id = ?"
          : "UPDATE admin_users SET failed_attempts = failed_attempts + 1 WHERE id = ?",
        [u.id],
      );
      if (fails >= MAX_FAILS) await logActivity(u.id, "account_locked", "admin_users", u.id);
    }
    await exec("DELETE FROM login_attempts WHERE created_at < UTC_TIMESTAMP() - INTERVAL 1 DAY").catch(() => undefined);
    return { step: "password", error: "Invalid email or password.", email };
  }

  await exec("UPDATE admin_users SET failed_attempts = 0, locked_until = NULL WHERE id = ?", [u.id]);
  const hasDevice = (await listFactors(u.id)).some((f) => f.verified === 1);
  if (hasDevice) { await startSession(u.id, 1); return { step: "mfa-verify" }; }
  // First sign-in: set up the authenticator app before anything else.
  const enrollment = await startEnrollment(u.id, u.email, "First phone");
  await startSession(u.id, 1, enrollment.factorId);
  return { step: "mfa-enroll", enrollment };
}

export async function verifySecondFactor(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const s = await getSession();
  if (!s || s.aal !== 1) return { step: "password", error: "Your sign-in timed out. Please enter your password again." };
  const code = String(fd.get("code") || "").replace(/\s/g, "");
  const retry = async (error: string): Promise<LoginState> =>
    s.pending_factor_id ? { step: "mfa-enroll", enrollment: await enrollmentFor(s.pending_factor_id, s.email), error } : { step: "mfa-verify", error };
  if (!/^\d{6}$/.test(code)) return await retry("Enter the 6-digit code from your authenticator app.");

  if (await checkCode(s.admin_id, code, s.pending_factor_id)) {
    await exec("UPDATE admin_users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?", [s.admin_id]);
    await logActivity(s.admin_id, s.pending_factor_id ? "mfa_enrolled" : "sign_in", "admin_users", s.admin_id);
    await upgradeSession(s);
    return { step: "done" };
  }
  await exec("UPDATE admin_sessions SET mfa_failures = mfa_failures + 1 WHERE id = ?", [s.id]);
  if (s.mfa_failures + 1 >= MAX_FAILS) {
    await endSession();
    return { step: "password", error: "Too many wrong codes. Please sign in again." };
  }
  return await retry("That code didn't work. Check the time on your phone and try the newest code.");
}

export async function cancelSignIn(): Promise<LoginState> {
  await endSession();
  return { step: "password" };
}
