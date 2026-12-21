/**
 * Creates the tables and adds the starter content (services, industries, contact details).
 * Safe to run again: existing tables and rows are left as they are.
 *   npm run db:setup
 */
import { readFileSync } from "node:fs";
import mysql from "mysql2/promise";
import { dbConfig, loadEnv } from "./_env.ts";

loadEnv();
const c = await mysql.createConnection({ ...dbConfig(), multipleStatements: true });
await c.query("SET time_zone = '+00:00'");
await c.query(readFileSync("db/schema.sql", "utf8"));
await c.query(readFileSync("db/seed.sql", "utf8"));
const [rows] = await c.query("SELECT (SELECT COUNT(*) FROM services) AS services, (SELECT COUNT(*) FROM admin_users) AS admins");
console.log("Database ready:", (rows as Record<string, number>[])[0]);
await c.end();
