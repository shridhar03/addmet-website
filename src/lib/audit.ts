import "server-only";
import { exec, toJson } from "@/lib/db/mysql";

export async function logActivity(actorId: string, action: string, entity: string, entityId?: string | null, details: Record<string, unknown> = {}) {
  await exec("INSERT INTO activity_logs (actor_id, action, entity, entity_id, details) VALUES (?,?,?,?,?)",
    [actorId, action, entity, entityId ?? null, toJson(details)]).catch((e) => console.error("audit log failed", e.message));
}
