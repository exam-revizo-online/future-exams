/**
 * Admin server functions. Every handler in this file:
 *   1. Runs through `requireSupabaseAuth` (proves caller is signed in).
 *   2. Calls `assertAdmin(context.userId)` (proves caller holds the admin role).
 *   3. Records an audit entry for any state-changing action.
 *
 * These are the ONLY endpoints the admin UI is allowed to call for privileged
 * work. Client-side role checks are strictly a UX affordance — the real gate
 * is here, on the server.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

// ---------- Status ----------

export const getAdminStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId as string);
    const roles = (data ?? []).map((r) => r.role as string);
    return { isAdmin: roles.includes("admin"), roles };
  });

// ---------- Dashboard analytics ----------

export const getAdminAnalytics = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdmin } = await import("@/lib/admin/guard.server");
    await assertAdmin(context.userId as string);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [users, papers, bundles, predicted, purchases, paid, tickets] = await Promise.all([
      supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("past_papers").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("bundles").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("predicted_papers").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("purchases").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("purchases").select("id", { count: "exact", head: true }).eq("status", "paid"),
      supabaseAdmin.from("support_tickets").select("id", { count: "exact", head: true }),
    ]);

    return {
      users: users.count ?? 0,
      papers: papers.count ?? 0,
      bundles: bundles.count ?? 0,
      predicted: predicted.count ?? 0,
      purchases: purchases.count ?? 0,
      paidPurchases: paid.count ?? 0,
      tickets: tickets.count ?? 0,
    };
  });

// ---------- Users ----------

export const listUsers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    search: z.string().max(120).optional(),
    limit: z.number().int().min(1).max(200).default(50),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { assertAdmin } = await import("@/lib/admin/guard.server");
    await assertAdmin(context.userId as string);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let q = supabaseAdmin
      .from("profiles")
      .select("id, username, display_name, qualification, exam_board, account_status, created_at")
      .order("created_at", { ascending: false })
      .limit(data.limit);
    if (data.search) {
      const term = data.search.replace(/[^\p{L}\p{N} _@.-]/gu, "").replace(/[%_]/g, "").trim();
      if (term) {
        q = q.or(`username.ilike.%${term}%,display_name.ilike.%${term}%,id.ilike.%${term}%`);
      }
    }
    const { data: users, error } = await q;
    if (error) throw new Error(error.message);

    const ids = (users ?? []).map((u) => u.id);
    let rolesByUser: Record<string, string[]> = {};
    if (ids.length) {
      const { data: roles } = await supabaseAdmin
        .from("user_roles")
        .select("user_id, role")
        .in("user_id", ids);
      for (const r of roles ?? []) {
        (rolesByUser[r.user_id] ||= []).push(r.role);
      }
    }
    return { users: (users ?? []).map((u) => ({ ...u, roles: rolesByUser[u.id] ?? [] })) };
  });

const RoleEnum = z.enum(["admin", "moderator", "teacher", "content_editor", "student"]);

export const grantUserRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().min(1), role: RoleEnum }).parse(d))
  .handler(async ({ data, context }) => {
    const { assertAdmin, logAdminAction } = await import("@/lib/admin/guard.server");
    const actorId = await assertAdmin(context.userId as string);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: data.userId, role: data.role }, { onConflict: "user_id,role" });
    if (error) throw new Error(error.message);
    await logAdminAction({ actorId, action: "role.grant", targetType: "user", targetId: data.userId, meta: { role: data.role } });
    return { ok: true };
  });

export const revokeUserRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().min(1), role: RoleEnum }).parse(d))
  .handler(async ({ data, context }) => {
    const { assertAdmin, logAdminAction } = await import("@/lib/admin/guard.server");
    const actorId = await assertAdmin(context.userId as string);
    if (data.role === "admin" && data.userId === actorId) {
      throw new Error("You cannot revoke your own admin role.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("user_roles")
      .delete()
      .eq("user_id", data.userId)
      .eq("role", data.role);
    if (error) throw new Error(error.message);
    await logAdminAction({ actorId, action: "role.revoke", targetType: "user", targetId: data.userId, meta: { role: data.role } });
    return { ok: true };
  });

// ---------- Papers / bundles / predicted ----------

export const listPapers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdmin } = await import("@/lib/admin/guard.server");
    await assertAdmin(context.userId as string);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("past_papers")
      .select("id, subject, exam_board, qualification, year, paper_number, paper_name, paper_type, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return { papers: data ?? [] };
  });

export const deletePaper = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { assertAdmin, logAdminAction } = await import("@/lib/admin/guard.server");
    const actorId = await assertAdmin(context.userId as string);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("past_papers").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await logAdminAction({ actorId, action: "paper.delete", targetType: "past_paper", targetId: data.id });
    return { ok: true };
  });

export const listBundlesAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdmin } = await import("@/lib/admin/guard.server");
    await assertAdmin(context.userId as string);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("bundles")
      .select("id, slug, title, price_pence, badge, sort_order, created_at")
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return { bundles: data ?? [] };
  });

export const updateBundlePrice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), pricePence: z.number().int().min(0).max(1_000_000) }).parse(d))
  .handler(async ({ data, context }) => {
    const { assertAdmin, logAdminAction } = await import("@/lib/admin/guard.server");
    const actorId = await assertAdmin(context.userId as string);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("bundles").update({ price_pence: data.pricePence }).eq("id", data.id);
    if (error) throw new Error(error.message);
    await logAdminAction({ actorId, action: "bundle.update_price", targetType: "bundle", targetId: data.id, meta: { pricePence: data.pricePence } });
    return { ok: true };
  });

export const listPredictedAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdmin } = await import("@/lib/admin/guard.server");
    await assertAdmin(context.userId as string);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("predicted_papers")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return { predicted: data ?? [] };
  });

// ---------- Orders ----------

export const listOrders = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ limit: z.number().int().min(1).max(500).default(100) }).parse(d))
  .handler(async ({ data, context }) => {
    const { assertAdmin } = await import("@/lib/admin/guard.server");
    await assertAdmin(context.userId as string);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("purchases")
      .select("id, user_id, status, amount_pence, bundle_id, predicted_paper_id, stripe_session_id, refund_status, created_at")
      .order("created_at", { ascending: false })
      .limit(data.limit);
    if (error) throw new Error(error.message);
    return { orders: rows ?? [] };
  });

// ---------- Announcements ----------

export const listAnnouncementsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdmin } = await import("@/lib/admin/guard.server");
    await assertAdmin(context.userId as string);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return { announcements: data ?? [] };
  });

export const upsertAnnouncement = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    id: z.string().uuid().optional(),
    title: z.string().min(1).max(200),
    body: z.string().min(1).max(5000),
    published: z.boolean().default(false),
    featured: z.boolean().default(false),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { assertAdmin, logAdminAction } = await import("@/lib/admin/guard.server");
    const actorId = await assertAdmin(context.userId as string);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const payload = {
      title: data.title,
      body: data.body,
      published: data.published,
      featured: data.featured,
      published_at: data.published ? new Date().toISOString() : null,
      author_id: actorId,
    };
    if (data.id) {
      const { error } = await supabaseAdmin.from("announcements").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      await logAdminAction({ actorId, action: "announcement.update", targetType: "announcement", targetId: data.id });
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await supabaseAdmin
      .from("announcements").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    await logAdminAction({ actorId, action: "announcement.create", targetType: "announcement", targetId: row.id });
    return { ok: true, id: row.id };
  });

export const deleteAnnouncement = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { assertAdmin, logAdminAction } = await import("@/lib/admin/guard.server");
    const actorId = await assertAdmin(context.userId as string);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("announcements").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await logAdminAction({ actorId, action: "announcement.delete", targetType: "announcement", targetId: data.id });
    return { ok: true };
  });

// ---------- Audit log ----------

export const listAuditLog = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ limit: z.number().int().min(1).max(500).default(100) }).parse(d))
  .handler(async ({ data, context }) => {
    const { assertAdmin } = await import("@/lib/admin/guard.server");
    await assertAdmin(context.userId as string);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("admin_audit_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(data.limit);
    if (error) throw new Error(error.message);
    return { entries: rows ?? [] };
  });
