import "server-only";
import { createHash } from "node:crypto";
import { one } from "@/lib/db/mysql";

export function hashIp(ip: string): string {
  return createHash("sha256").update(`${process.env.RATE_LIMIT_SALT || process.env.APP_SECRET || "addmet"}:${ip}`).digest("hex").slice(0, 32);
}

export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
}

/** Database-backed limiter: counts enquiries created by this IP hash in the window. */
export async function isRateLimited(ipHash: string, max = 5, windowMinutes = 15): Promise<boolean> {
  const r = await one<{ n: number }>(
    "SELECT COUNT(*) AS n FROM enquiries WHERE ip_hash = ? AND created_at >= UTC_TIMESTAMP() - INTERVAL ? MINUTE",
    [ipHash, windowMinutes],
  );
  return Number(r?.n ?? 0) >= max;
}
