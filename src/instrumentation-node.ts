import { ensureSchema } from "@/lib/db/setup";

try { await ensureSchema(); console.log("Database schema ready"); }
catch (e) { console.error("Database setup failed", (e as Error).message); }
