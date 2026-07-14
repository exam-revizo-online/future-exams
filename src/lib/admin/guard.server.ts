/**
 * Server-only admin guard + audit log helpers.
 * NEVER import this from a client bundle — it uses the service-role client.
 *
 * Every admin-only server function/route MUST call `assertAdmin(userId)` before
 * doing any privileged work. The middleware only proves the caller is signed in;
 * `assertAdmin` proves they hold the `admin` role in the database.
 */
export async function assertAdmin(userId: string | undefined | null): Promise<string> {
  if (!userId) throw new Error("Forbidden");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) {
    console.error("[assertAdmin] role lookup failed", error);
    throw new Error("Forbidden");
  }
  if (!data) throw new Error("Forbidden");
  return userId;
}

/**
 * Returns true if the caller is an admin (also true for future roles that get
 * complimentary access to paid content). Kept as a single choke-point so we can
 * extend entitlement without touching every download function.
 */
export async function hasAdminEntitlement(userId: string | undefined | null): Promise<boolean> {
  if (!userId) return false;
  try {
    await assertAdmin(userId);
    return true;
  } catch {
    return false;
  }
}

export type AdminAuditEntry = {
  actorId: string;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  meta?: Record<string, unknown>;
};

export async function logAdminAction(entry: AdminAuditEntry): Promise<void> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("admin_audit_log").insert({
      actor_id: entry.actorId,
      action: entry.action,
      target_type: entry.targetType ?? null,
      target_id: entry.targetId ?? null,
      meta: (entry.meta ?? {}) as never,
    });
  } catch (e) {
    // Auditing must never break the mutation, but we do want visibility.
    console.error("[logAdminAction] failed", e);
  }
}
