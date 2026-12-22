"use server";
import { headers } from "next/headers";
import { exec, isDbConfigured, one } from "@/lib/db/mysql";
import { dummyHash, verifyPassword } from "@/lib/auth/password";
import { checkCode, enrollmentFor, listFactors, startEnrollment, type Enrollment } from "@/lib/auth/mfa";
import { endSession, getSession, startSession, upgradeSession } from "@/lib/auth/session";
import { claimCodeTry, claimPasswordTry, clearCodeTries, clearPasswordTries, isPaused, LOCK_MINUTES, MAX_FAILS } from "@/lib/auth/limits";
import { clientIp, hashIp } from "@/lib/rate-limit";
import { logActivity } from "@/lib/audit";

export type LoginState =
  | { step: "password"; error?: string; email?: string }
  | { step: "mfa-verify"; error?: string }
  | { step: "mfa-enroll"; enrollment: Enrollment; error?: string }
  | { step: "done" };

const IP_MAX = 20;
const TOO_MANY = `Too many attempts. Please wait ${LOCK_MINUTES} minutes and try again.`;

// The same words for a wrong password, an unknown email and a locked account, so the form never reveals which emails are admins.
const WRONG = `Invalid email or password. After ${MAX_FAILS} wrong tries, sign-in pauses for ${LOCK_MINUTES} minutes.`;

type AdminRow = { id: string; email: string; password_hash: string };

export async function signInWithPassword(_prev: LoginState, fd: FormData): Promise<LoginState> {
  if (!isDbConfigured) return { step: "password", error: "The database is not configured yet." };
  const email = String(fd.get("email") || "").trim().toLowerCase().slice(0, 190);
  const password = String(fd.get("password") || "").slice(0, 200);
  const ip = hashIp(clientIp(await headers()));

  const recent = await one<{ n: number }>("SELECT COUNT(*) AS n FROM login_attempts WHERE ip_hash = ? AND created_at > UTC_TIMESTAMP() - INTERVAL ? MINUTE", [ip, LOCK_MINUTES]);
  if (Number(recent?.n) >= IP_MAX) return { step: "password", error: TOO_MANY };

  const u = await one<AdminRow>(
    "SELECT id, email, password_hash FROM admin_users WHERE email = ?", [email]);
  const allowed = u ? await claimPasswordTry(u.id) : false;
  const ok = await verifyPassword(password, u?.password_hash ?? (await dummyHash()));

  if (!u || !allowed || !ok) {
    await exec("INSERT INTO login_attempts (ip_hash) VALUES (?)", [ip]);
    if (u && allowed && (await isPaused("password", u.id))) await logActivity(u.id, "account_locked", "admin_users", u.id);
    await exec("DELETE FROM login_attempts WHERE created_at < UTC_TIMESTAMP() - INTERVAL 1 DAY").catch(() => undefined);
    return { step: "password", error: WRONG, email };
  }

  await clearPasswordTries(u.id);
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

  if (!(await claimCodeTry(s.admin_id))) {
    await endSession();
    return { step: "password", error: TOO_MANY };
  }
  if (await checkCode(s.admin_id, code, s.pending_factor_id)) {
    await clearCodeTries(s.admin_id);
    await exec("UPDATE admin_users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?", [s.admin_id]);
    await logActivity(s.admin_id, s.pending_factor_id ? "mfa_enrolled" : "sign_in", "admin_users", s.admin_id);
    await upgradeSession(s);
    return { step: "done" };
  }
  if (await isPaused("code", s.admin_id)) {
    // Someone got the password right and the code wrong too often: worth showing in the activity log.
    await logActivity(s.admin_id, "wrong_2fa_codes", "admin_users", s.admin_id);
    await endSession();
    return { step: "password", error: `Too many wrong codes. Please wait ${LOCK_MINUTES} minutes and sign in again.` };
  }
  return await retry("That code didn't work. Check the time on your phone and try the newest code.");
}

export async function cancelSignIn(): Promise<LoginState> {
  await endSession();
  return { step: "password" };
}
