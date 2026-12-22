"use server";
import { assertAdmin } from "@/lib/auth/admin";
import { checkCode, listFactors, startEnrollment, type Enrollment } from "@/lib/auth/mfa";
import { hashPassword, MIN_PASSWORD_LENGTH, verifyPassword } from "@/lib/auth/password";
import { claimPasswordTry, clearPasswordTries } from "@/lib/auth/limits";
import { endOtherSessions } from "@/lib/auth/session";
import { exec, one } from "@/lib/db/mysql";
import { logActivity } from "@/lib/audit";

export type DeviceView = { id: string; name: string; created_at: string };
type Result<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; message: string };

export async function getDevices(): Promise<DeviceView[]> {
  const { user } = await assertAdmin();
  return (await listFactors(user.id)).filter((f) => f.verified === 1).map((f) => ({ id: f.id, name: f.name, created_at: f.created_at.toISOString() }));
}

export async function beginAddDevice(name: string): Promise<Result<Enrollment>> {
  const { user } = await assertAdmin();
  const clean = name.trim().replace(/[^\p{L}\p{N} ._'-]/gu, "").slice(0, 40) || "Backup phone";
  return { ok: true, data: await startEnrollment(user.id, user.email, clean) };
}

export async function confirmAddDevice(factorId: string, code: string): Promise<Result> {
  const { user, session } = await assertAdmin();
  const f = await one<{ id: string }>("SELECT id FROM admin_mfa_factors WHERE id = ? AND admin_id = ? AND verified = 0", [factorId, user.id]);
  if (!f) return { ok: false, message: "This setup has expired. Start again." };
  if (!(await checkCode(user.id, code.replace(/\s/g, ""), factorId))) return { ok: false, message: "That code didn't work. Check the phone's time and try the newest code." };
  await logActivity(user.id, "mfa_device_added", "admin_users", user.id);
  void session;
  return { ok: true, message: "Device added. Either phone can now be used to sign in." };
}

export async function cancelAddDevice(factorId: string): Promise<void> {
  const { user } = await assertAdmin();
  await exec("DELETE FROM admin_mfa_factors WHERE id = ? AND admin_id = ? AND verified = 0", [factorId, user.id]);
}

export async function removeDevice(factorId: string): Promise<Result> {
  const { user, session } = await assertAdmin();
  const devices = (await listFactors(user.id)).filter((f) => f.verified === 1);
  if (devices.length < 2) return { ok: false, message: "You can't remove your only device. Add another phone first." };
  if (!devices.some((d) => d.id === factorId)) return { ok: false, message: "Device not found." };
  await exec("DELETE FROM admin_mfa_factors WHERE id = ? AND admin_id = ?", [factorId, user.id]);
  await endOtherSessions(session); // a lost phone may still be signed in
  await logActivity(user.id, "mfa_device_removed", "admin_users", user.id);
  return { ok: true, message: "Device removed. Other signed-in browsers were signed out." };
}

export async function changePassword(current: string, next: string): Promise<Result> {
  const { user, session } = await assertAdmin();
  if (next.length < MIN_PASSWORD_LENGTH) return { ok: false, message: `Use at least ${MIN_PASSWORD_LENGTH} characters.` };
  if (next.length > 200) return { ok: false, message: "That password is too long." };
  if (!(await claimPasswordTry(user.id))) return { ok: false, message: "Too many wrong passwords. Please wait 15 minutes and try again." };
  const row = await one<{ password_hash: string }>("SELECT password_hash FROM admin_users WHERE id = ?", [user.id]);
  if (!row || !(await verifyPassword(current, row.password_hash))) return { ok: false, message: "Your current password is not correct." };
  await clearPasswordTries(user.id);
  await exec("UPDATE admin_users SET password_hash = ? WHERE id = ?", [await hashPassword(next), user.id]);
  await endOtherSessions(session); // sign out any other browser that was signed in
  await logActivity(user.id, "password_changed", "admin_users", user.id);
  return { ok: true, message: "Password changed. Other signed-in browsers were signed out." };
}
