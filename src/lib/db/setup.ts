import mysql from "mysql2/promise";
import { isDbConfigured } from "./mysql";
import { SCHEMA_SQL as schema, SEED_SQL as seed } from "./sql.generated";

/**
 * Creates the tables and starter content when the server starts (idempotent: CREATE TABLE IF NOT
 * EXISTS / INSERT IGNORE), so a fresh Hostinger database needs no SSH or manual SQL.
 */
export async function ensureSchema(): Promise<void> {
  if (!isDbConfigured) return;
  const c = await mysql.createConnection({
    host: process.env.DB_HOST || "127.0.0.1", port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME,
    charset: "utf8mb4", multipleStatements: true,
  });
  try {
    await c.query("SET time_zone = '+00:00'");
    await c.query(schema);
    await c.query(seed);
  } finally { await c.end(); }
}
