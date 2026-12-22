/**
 * Admin account tools (run on the server over SSH, or locally against the database).
 *   npm run admin -- create   owner@example.com     new admin; prints a one-time password
 *   npm run admin -- reset-password owner@example.com   new one-time password, unlocks the account
 *   npm run admin -- reset-2fa owner@example.com        removes all 2FA phones; next sign-in sets one up again
 *   npm run admin -- list
 * Set ADMIN_PASSWORD to choose the password instead of generating one.
 */
import { randomBytes, randomUUID } from "node:crypto";
import mysql from "mysql2/promise";
import { hashPassword, MIN_PASSWORD_LENGTH } from "../src/lib/auth/password.ts";
import { dbConfig, loadEnv } from "./_env.ts";

loadEnv();
const [cmd, rawEmail] = process.argv.slice(2);
const email = (rawEmail || "").trim().toLowerCase();
const c = await mysql.createConnection(dbConfig());
await c.query("SET time_zone = '+00:00'");

function newPassword(): string {
  const p = process.env.ADMIN_PASSWORD || randomBytes(12).toString("base64url");
  if (p.length < MIN_PASSWORD_LENGTH) { console.error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`); process.exit(1); }
  return p;
}
async function findId(): Promise<string> {
  const [r] = await c.query("SELECT id FROM admin_users WHERE email = ?", [email]);
  const id = (r as { id: string }[])[0]?.id;
  if (!id) { console.error(`No admin with email ${email}`); process.exit(1); }
  return id;
}
const show = (pw: string) => !process.env.ADMIN_PASSWORD && console.log(`Temporary password: ${pw}\nSign in at /admin/login, then change it under Security & 2FA.`);

try {
  if (cmd === "create") {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Give a valid email");
    const pw = newPassword();
    await c.execute("INSERT INTO admin_users (id, email, password_hash) VALUES (?,?,?)", [randomUUID(), email, await hashPassword(pw)]);
    console.log(`Admin ${email} created.`); show(pw);
  } else if (cmd === "reset-password") {
    const id = await findId(), pw = newPassword();
    await c.execute("UPDATE admin_users SET password_hash = ?, failed_attempts = 0, locked_until = NULL WHERE id = ?", [await hashPassword(pw), id]);
    await c.execute("DELETE FROM admin_sessions WHERE admin_id = ?", [id]);
    console.log(`Password reset for ${email}.`); show(pw);
  } else if (cmd === "reset-2fa") {
    const id = await findId();
    await c.execute("DELETE FROM admin_mfa_factors WHERE admin_id = ?", [id]);
    await c.execute("DELETE FROM admin_mfa_limits WHERE admin_id = ?", [id]);
    await c.execute("DELETE FROM admin_sessions WHERE admin_id = ?", [id]);
    console.log(`2FA removed for ${email}. The next sign-in will ask to scan a new QR code.`);
  } else if (cmd === "list") {
    const [r] = await c.query("SELECT u.email, u.last_login_at, (SELECT COUNT(*) FROM admin_mfa_factors f WHERE f.admin_id = u.id AND f.verified = 1) AS phones FROM admin_users u");
    console.table(r);
  } else {
    console.log("Usage: npm run admin -- create|reset-password|reset-2fa <email> | list");
  }
} catch (e) {
  console.error((e as Error).message); process.exitCode = 1;
} finally { await c.end(); }
