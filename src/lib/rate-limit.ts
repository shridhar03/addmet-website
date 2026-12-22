import "server-only";
import { createHash } from "node:crypto";
import { one } from "@/lib/db/mysql";

export function hashIp(ip: string): string {
  return createHash("sha256").update(`${process.env.RATE_LIMIT_SALT || process.env.APP_SECRET || "addmet"}:${ip}`).digest("hex").slice(0, 32);
}

export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
}

/** Most enquiries accepted from everyone together. Far above normal traffic; stops a script from filling the disk. */
const SITE_MAX_PER_HOUR = 30, SITE_MAX_PER_DAY = 150;

/**
 * Database-backed limiter for the enquiry form: per visitor, plus a ceiling for the whole site.
 * The visitor's address comes from a header that a script can fake, so the per-visitor limit
 * alone isn't enough.
 */
export async function isRateLimited(ipHash: string, max = 5, windowMinutes = 15): Promise<boolean> {
  const r = await one<{ mine: number; hour: number; day: number }>(
    `SELECT COALESCE(SUM(ip_hash = ? AND created_at >= UTC_TIMESTAMP() - INTERVAL ? MINUTE), 0) AS mine,
            COALESCE(SUM(created_at >= UTC_TIMESTAMP() - INTERVAL 1 HOUR), 0) AS hour,
            COUNT(*) AS day
       FROM enquiries WHERE created_at >= UTC_TIMESTAMP() - INTERVAL 1 DAY`,
    [ipHash, windowMinutes],
  );
  return Number(r?.mine) >= max || Number(r?.hour) >= SITE_MAX_PER_HOUR || Number(r?.day) >= SITE_MAX_PER_DAY;
}
