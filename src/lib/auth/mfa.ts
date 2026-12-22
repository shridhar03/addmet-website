import "server-only";
import { randomUUID } from "node:crypto";
import QRCode from "qrcode";
import { exec, one, query } from "@/lib/db/mysql";
import { newTotpSecret, otpauthUrl, verifyTotp } from "./totp";
import { open, seal } from "./secretbox";

export type Factor = { id: string; name: string; verified: number; created_at: Date; secret_enc: string; last_used_step: number };
export type Enrollment = { factorId: string; qr: string; secret: string };

export const listFactors = (adminId: string) =>
  query<Factor>("SELECT id, name, verified, created_at, secret_enc, last_used_step FROM admin_mfa_factors WHERE admin_id = ? ORDER BY created_at", [adminId]);

/** Creates an unverified authenticator entry and the QR code to scan. Clears earlier half-finished ones. */
export async function startEnrollment(adminId: string, email: string, name: string): Promise<Enrollment> {
  await exec("DELETE FROM admin_mfa_factors WHERE admin_id = ? AND verified = 0", [adminId]);
  const id = randomUUID(), secret = newTotpSecret();
  await exec("INSERT INTO admin_mfa_factors (id, admin_id, name, secret_enc) VALUES (?,?,?,?)", [id, adminId, name.slice(0, 60), seal(secret)]);
  return enrollmentFor(id, email, secret);
}

export async function enrollmentFor(factorId: string, email: string, secret?: string): Promise<Enrollment> {
  if (!secret) {
    const f = await one<{ secret_enc: string }>("SELECT secret_enc FROM admin_mfa_factors WHERE id = ?", [factorId]);
    if (!f) throw new Error("Setup expired");
    secret = open(f.secret_enc);
  }
  const qr = await QRCode.toDataURL(otpauthUrl(secret, email), { margin: 1, width: 220 });
  return { factorId, qr, secret: secret.replace(/(.{4})/g, "$1 ").trim() };
}

/**
 * Checks a 6-digit code. With factorId, only that (new) device is checked and it becomes verified;
 * otherwise any verified device of the admin is accepted. The used time-step is stored so the
 * same code can't be used twice.
 */
export async function checkCode(adminId: string, code: string, factorId?: string | null): Promise<boolean> {
  const factors = (await listFactors(adminId)).filter((f) => (factorId ? f.id === factorId : f.verified === 1));
  for (const f of factors) {
    const step = verifyTotp(code, open(f.secret_enc), Number(f.last_used_step));
    if (step == null) continue;
    // Conditional update: two requests racing with the same code can't both succeed.
    const r = await exec("UPDATE admin_mfa_factors SET last_used_step = ?, verified = 1 WHERE id = ? AND last_used_step < ?", [step, f.id, step]);
    if (r.affectedRows === 1) return true;
  }
  return false;
}
