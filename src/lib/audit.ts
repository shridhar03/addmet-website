import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function logActivity(
  supabase: SupabaseClient,
  actorId: string,
  action: string,
  entity: string,
  entityId?: string | null,
  details: Record<string, unknown> = {},
) {
  const { error } = await supabase
    .from("activity_logs")
    .insert({ actor_id: actorId, action, entity, entity_id: entityId ?? null, details });
  if (error) console.error("audit log failed", error.message);
}
