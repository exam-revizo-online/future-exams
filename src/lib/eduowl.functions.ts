import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";





export const listEduOwlConversations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("educudo_conversations")
      .select("id,title,created_at,updated_at")
      .eq("user_id", context.userId)
      .order("updated_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return { conversations: data ?? [] };
  });

export const getEduOwlMessages = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ conversationId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: conversation, error: conversationError } = await supabaseAdmin
      .from("educudo_conversations")
      .select("id")
      .eq("id", data.conversationId)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (conversationError) throw new Error(conversationError.message);
    if (!conversation) throw new Error("Conversation not found");

    const { data: msgs, error } = await supabaseAdmin
      .from("educudo_messages")
      .select("id,role,content,created_at")
      .eq("conversation_id", data.conversationId)
      .order("created_at");
    if (error) throw new Error(error.message);
    return { messages: msgs ?? [] };
  });

export const createEduOwlConversation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ title: z.string().min(1).max(120).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { userId } = context;
    const { data: conv, error } = await supabaseAdmin
      .from("educudo_conversations")
      .insert({ user_id: userId, title: data.title ?? "New chat" })
      .select("id,title,created_at,updated_at")
      .single();
    if (error) throw new Error(error.message);
    return { conversation: conv };
  });

export const deleteEduOwlConversation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ conversationId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("educudo_conversations")
      .delete()
      .eq("id", data.conversationId)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const sendEduOwlMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        conversationId: z.string().uuid().optional().nullable(),
        content: z.string().trim().min(1).max(4000),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("EduOwl is not configured. Please contact support.");


    const { prepareEduOwlTurn, finalizeEduOwlTurn } = await import("@/lib/eduowl-core.server");
    const { conversationId, messages } = await prepareEduOwlTurn({
      userId,
      content: data.content,
      conversationId: data.conversationId ?? null,
    });

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "google/gemini-2.5-flash", messages }),
    });
    if (res.status === 429) throw new Error("EduOwl is taking a quick breather (rate limited). Try again in a moment.");
    if (res.status === 402) throw new Error("EduOwl credits are exhausted. Please try later.");
    if (!res.ok) {
      const t = await res.text();
      console.error("[eduowl] gateway error", res.status, t);
      throw new Error("EduOwl couldn't reply just now.");
    }
    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const reply = json.choices?.[0]?.message?.content?.trim() ?? "Hoot! Couldn't think of anything. Try again?";

    await finalizeEduOwlTurn({ userId, conversationId, reply });
    return { reply, conversationId };
  });
