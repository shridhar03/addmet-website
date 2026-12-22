import "server-only";
import { exec, one } from "@/lib/db/mysql";

/**
 * Per-account limits on wrong passwords and wrong 6-digit codes.
 *
 * A try is counted BEFORE the password or code is checked, in one conditional UPDATE, so sending
 * many guesses at the same moment can't get past the limit. MySQL applies SET from left to right:
 * the second expression sees the new counter. A correct answer clears the counter.
 */
export const MAX_FAILS = 5, LOCK_MINUTES = 15;

const claimSql = (table: string, id: string, counter: string) => `
  UPDATE ${table}
     SET ${counter} = IF(locked_until IS NULL, ${counter} + 1, 1),
         locked_until = IF(${counter} >= ${MAX_FAILS}, UTC_TIMESTAMP() + INTERVAL ${LOCK_MINUTES} MINUTE, NULL)
   WHERE ${id} = ? AND (locked_until IS NULL OR locked_until <= UTC_TIMESTAMP())`;

/** Counts one password try. False means the account is locked and the password must not be accepted. */
export async function claimPasswordTry(adminId: string): Promise<boolean> {
  return (await exec(claimSql("admin_users", "id", "failed_attempts"), [adminId])).affectedRows === 1;
}
export async function clearPasswordTries(adminId: string): Promise<void> {
  await exec("UPDATE admin_users SET failed_attempts = 0, locked_until = NULL WHERE id = ?", [adminId]);
}

/**
 * Counts one 6-digit-code try. Kept per account, not per sign-in: someone who knows the password
 * could otherwise sign in again after every five codes and keep guessing.
 */
export async function claimCodeTry(adminId: string): Promise<boolean> {
  await exec("INSERT IGNORE INTO admin_mfa_limits (admin_id) VALUES (?)", [adminId]);
  return (await exec(claimSql("admin_mfa_limits", "admin_id", "failures"), [adminId])).affectedRows === 1;
}
export async function clearCodeTries(adminId: string): Promise<void> {
  await exec("UPDATE admin_mfa_limits SET failures = 0, locked_until = NULL WHERE admin_id = ?", [adminId]);
}

/** True while the account is paused; used after a wrong answer to record the lock and say so. */
export async function isPaused(kind: "password" | "code", adminId: string): Promise<boolean> {
  const [table, id] = kind === "password" ? ["admin_users", "id"] : ["admin_mfa_limits", "admin_id"];
  const r = await one<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table} WHERE ${id} = ? AND locked_until > UTC_TIMESTAMP()`, [adminId]);
  return Number(r?.n) > 0;
}
