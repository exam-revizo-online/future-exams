import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";
import { sweepStuckEscalatingTickets } from "@/lib/support-tickets.functions";

async function assertAdmin(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("Forbidden");
}

const STATUS_VALUES = [
  "pending_admin_response",
  "awaiting_admin_response",
  "needs_human",
  "escalating",
  "escalation_failed",
  "in_progress",
  "closed",
] as const;

const listSchema = z.object({
  status: z.enum(["all", ...STATUS_VALUES]).default("all"),
  limit: z.number().int().min(1).max(200).default(100),
});

export const listSupportTickets = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => listSchema.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId as string);
    // Best-effort sweep so no ticket lingers as "escalating".
    await sweepStuckEscalatingTickets();

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let query = supabaseAdmin
      .from("support_tickets")
      .select("ticket_id, user_id, user_email, logged_in, message, page_url, status, email_sent, rating, feedback, closure_reason, created_at, updated_at")
      .order("created_at", { ascending: false })
      .limit(data.limit);
    if (data.status !== "all") query = query.eq("status", data.status);
    const { data: rows, error } = await query;
    if (error) {
      console.error("[listSupportTickets]", error);
      throw new Error("Could not load support tickets.");
    }
    return { tickets: rows ?? [] };
  });

const updateSchema = z.object({
  ticketId: z.string().min(3).max(64),
  status: z.enum(STATUS_VALUES),
});

export const updateSupportTicketStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => updateSchema.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId as string);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("support_tickets")
      .update({ status: data.status })
      .eq("ticket_id", data.ticketId);
    if (error) {
      console.error("[updateSupportTicketStatus]", error);
      throw new Error("Could not update ticket.");
    }
    return { ok: true };
  });
