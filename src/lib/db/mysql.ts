import "server-only";
import mysql, { type Pool, type PoolConnection, type ResultSetHeader } from "mysql2/promise";

/**
 * MySQL connection pool (Hostinger). On Hostinger the app connects to 127.0.0.1:3306.
 * Every query uses placeholders (?), never string building, so user input can't change SQL.
 */
export const isDbConfigured = Boolean(process.env.DB_NAME && process.env.DB_USER);

const g = globalThis as unknown as { __addmetPool?: Pool };
export function pool(): Pool {
  if (!isDbConfigured) throw new Error("Database is not configured (DB_NAME / DB_USER)");
  if (g.__addmetPool) return g.__addmetPool;
  g.__addmetPool = mysql.createPool({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    connectionLimit: 5,
    charset: "utf8mb4",
    timezone: "Z",
    dateStrings: false,
  });
  // Store and read every time in UTC, whatever the server's own time zone is.
  g.__addmetPool.pool.on("connection", (c) => { c.query("SET time_zone = '+00:00'"); });
  return g.__addmetPool;
}

type Params = (string | number | boolean | null | Date | Buffer)[];
export type Row = Record<string, unknown>;

export async function query<T = Row>(sql: string, params: Params = []): Promise<T[]> {
  const [rows] = await pool().query(sql, params);
  return rows as T[];
}
export async function one<T = Row>(sql: string, params: Params = []): Promise<T | null> {
  return (await query<T>(sql, params))[0] ?? null;
}
export async function exec(sql: string, params: Params = []): Promise<ResultSetHeader> {
  const [res] = await pool().execute(sql, params);
  return res as ResultSetHeader;
}
export async function tx<T>(fn: (c: PoolConnection) => Promise<T>): Promise<T> {
  const c = await pool().getConnection();
  try { await c.beginTransaction(); const r = await fn(c); await c.commit(); return r; }
  catch (e) { await c.rollback(); throw e; }
  finally { c.release(); }
}

/** JSON columns arrive as strings (LONGTEXT on MariaDB) or parsed (MySQL JSON); accept both. */
export function json<T>(v: unknown, fallback: T): T {
  if (v == null) return fallback;
  if (typeof v !== "string") return v as T;
  try { return JSON.parse(v) as T; } catch { return fallback; }
}
export const toJson = (v: unknown) => JSON.stringify(v ?? null);
export const iso = (d: unknown) => (d instanceof Date ? d.toISOString() : d == null ? null : String(d));
