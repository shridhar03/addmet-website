/** Loads DB settings for the command-line scripts from an env file (hPanel variables aren't visible over SSH). */
import { existsSync } from "node:fs";

export function loadEnv() {
  const file = process.env.ENV_FILE || [".env.production", ".env.local", ".env"].find((f) => existsSync(f));
  if (file && existsSync(file)) process.loadEnvFile(file);
  for (const k of ["DB_NAME", "DB_USER"]) if (!process.env[k]) { console.error(`Missing ${k}. Put the DB_* settings in .env.production or pass ENV_FILE=...`); process.exit(1); }
}

export const dbConfig = () => ({
  host: process.env.DB_HOST || "127.0.0.1", port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, charset: "utf8mb4",
});
