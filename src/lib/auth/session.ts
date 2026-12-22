import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { exec, one } from "@/lib/db/mysql";
import { clientIp, hashIp } from "@/lib/rate-limit";

export const SESSION_COOKIE = "am_admin";
const PASSWORD_STEP_MINUTES = 10;   // time allowed to type the 6-digit code after the password
const SESSION_HOURS = 12;            // a full sign-in lasts one working day

const sha = (t: string) => createHash("sha256").update(t).digest("hex");

export type Session = { id: string; admin_id: string; aal: number; pending_factor_id: string | null; mfa_failures: number; email: string };

async function setCookie(token: string, expires: Date) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires,
  });
}

/** Starts a session after the password step (aal 1), or replaces it with a fresh token at aal 2. */
export async function startSession(adminId: string, aal: 1 | 2, pendingFactorId: string | null = null): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + (aal === 2 ? SESSION_HOURS * 3600_000 : PASSWORD_STEP_MINUTES * 60_000));
  const h = await headers();
  await exec(
    "INSERT INTO admin_sessions (id, admin_id, aal, pending_factor_id, ip_hash, user_agent, expires_at) VALUES (?,?,?,?,?,?,?)",
    [sha(token), adminId, aal, pendingFactorId, hashIp(clientIp(h)), (h.get("user-agent") || "").slice(0, 255), expires],
  );
  await setCookie(token, expires);
  // Housekeeping: drop expired sessions.
  await exec("DELETE FROM admin_sessions WHERE expires_at < UTC_TIMESTAMP()").catch(() => undefined);
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  return one<Session>(
    `SELECT s.id, s.admin_id, s.aal, s.pending_factor_id, s.mfa_failures, u.email
       FROM admin_sessions s JOIN admin_users u ON u.id = s.admin_id
      WHERE s.id = ? AND s.expires_at > UTC_TIMESTAMP()`,
    [sha(token)],
  );
}

/** After a correct 6-digit code: new token (prevents session fixation) at aal 2. */
export async function upgradeSession(s: Session): Promise<void> {
  await exec("DELETE FROM admin_sessions WHERE id = ?", [s.id]);
  await startSession(s.admin_id, 2);
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await exec("DELETE FROM admin_sessions WHERE id = ?", [sha(token)]).catch(() => undefined);
  jar.delete(SESSION_COOKIE);
}

/** Signs the admin out everywhere except this session (after a password change or device removal). */
export async function endOtherSessions(s: Session): Promise<void> {
  await exec("DELETE FROM admin_sessions WHERE admin_id = ? AND id <> ?", [s.admin_id, s.id]);
}
