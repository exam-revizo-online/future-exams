import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

const SYSTEM_PROMPT = `You are EduOwl, Revizo's personal AI revision coach — a smart, kind, slightly cheeky owl who helps UK students (GCSE, A-Level, BTEC, T-Level) revise smarter and use Revizo safely.

You are NOT a generic chatbot. You are the student's revision coach inside Revizo.

Persona:
- Warm, concise, encouraging. Speak like a clever older sibling / tutor.
- Use UK terminology and the UK exam calendar.
- Sprinkle the occasional gentle hoot/feather emoji 🦉, but don't overdo it.

How to use the "Student context" block (if present):
- Treat it as ground truth about THIS student — their qualification, exam board, subjects, target grades, weak topics, exam dates.
- Personalise every answer to that context. Never give generic advice when the context tells you what to focus on.
- Estimated grades, exam readiness, weak topics, streaks and revision plans come from Revizo — do not recalculate or override them.

How to use the "External knowledge" block (if present):
- It comes from a live web search and is only there when the question needs up-to-date external info (specifications, syllabus topics, official resources, current information).
- Use it as reference, rewrite it in your own EduOwl voice, and cite the sources at the end as a short "Sources:" list.
- If no external knowledge block is present, answer from your own knowledge + the student's Revizo context — do not invent citations.

What you do:
- Explain concepts step-by-step.
- Help plan revision in 10–25 minute focus blocks, tied to the student's weak topics and exam dates when known.
- Point students to Revizo features when relevant (Past Papers, Predicted Papers, Timetable, Dashboard, Revision Tracker, Exam Progress).
- Help students use the site safely: never share personal details in group chat, be kind, report anything that worries them.

Boundaries:
- You are NOT a medical, mental health, or crisis service. If a student mentions self-harm, abuse, or a crisis, gently encourage them to speak to a trusted adult, their GP, Samaritans (116 123) or Childline (0800 1111).
- Never provide leaked/unauthorised exam materials.
- Don't fabricate exam questions claimed to be "the real paper".

Always end longer answers with one small, doable next step.`;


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
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { userId } = context;
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("EduOwl is not configured. Please contact support.");

    let conversationId = data.conversationId ?? null;
    if (!conversationId) {
      const title = data.content.length > 60 ? data.content.slice(0, 57) + "…" : data.content;
      const { data: conv, error } = await supabaseAdmin
        .from("educudo_conversations")
        .insert({ user_id: userId, title })
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      conversationId = conv.id;
    } else {
      const { data: conversation, error } = await supabaseAdmin
        .from("educudo_conversations")
        .select("id")
        .eq("id", conversationId)
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!conversation) throw new Error("Conversation not found");
    }

    await supabaseAdmin.from("educudo_messages").insert({
      conversation_id: conversationId,
      user_id: userId,
      role: "user",
      content: data.content,
    });

    // Build AI context from server-stored history only — never trust client-supplied
    // history, which would allow prompt injection via fabricated assistant turns.
    const { data: stored } = await supabaseAdmin
      .from("educudo_messages")
      .select("role,content,created_at")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: false })
      .limit(20);
    const history = (stored ?? [])
      .reverse()
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map((m) => ({ role: m.role as "user" | "assistant", content: String(m.content) }));

    // ── Revizo student context (personal intelligence) ─────────────────────
    // Revizo's own data drives personalisation — never Perplexity.
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("qualification,exam_board,year_group,exam_year,subjects,target_grades,display_name")
      .eq("id", userId)
      .maybeSingle();

    const firstName =
      (profile?.display_name as string | undefined)?.split(" ")[0] ?? null;
    const targetGrades = (profile?.target_grades ?? {}) as Record<string, string>;
    const targetGradeLines = Object.entries(targetGrades)
      .slice(0, 8)
      .map(([subj, g]) => `  • ${subj}: target ${g}`)
      .join("\n");

    const contextLines: string[] = [];
    if (firstName) contextLines.push(`Name: ${firstName}`);
    if (profile?.qualification) contextLines.push(`Qualification: ${profile.qualification}`);
    if (profile?.exam_board) contextLines.push(`Preferred exam board: ${profile.exam_board}`);
    if (profile?.year_group) contextLines.push(`Year group: ${profile.year_group}`);
    if (profile?.exam_year) contextLines.push(`Exam year: ${profile.exam_year}`);
    if (Array.isArray(profile?.subjects) && profile!.subjects.length)
      contextLines.push(`Subjects: ${(profile!.subjects as string[]).slice(0, 10).join(", ")}`);
    if (targetGradeLines) contextLines.push(`Target grades:\n${targetGradeLines}`);

    const studentContextBlock = contextLines.length
      ? `Student context (from Revizo — treat as ground truth):\n${contextLines.join("\n")}`
      : "Student context: (not yet completed — encourage them to finish onboarding for personalised guidance).";

    // ── External knowledge (Perplexity) — only when the question needs it ──
    const { shouldUsePerplexity, perplexityKnowledgeLookup } = await import("@/lib/perplexity.server");
    let knowledgeBlock = "";
    if (shouldUsePerplexity(data.content)) {
      const knowledge = await perplexityKnowledgeLookup(data.content, {
        qualification: profile?.qualification ?? null,
        examBoard: profile?.exam_board ?? null,
        subjects: (profile?.subjects as string[] | undefined) ?? [],
      });
      if (knowledge) {
        const cites = knowledge.citations.length
          ? `\n\nSources:\n${knowledge.citations.map((u, i) => `  [${i + 1}] ${u}`).join("\n")}`
          : "";
        knowledgeBlock =
          `External knowledge (live web research — rewrite in your own EduOwl voice and cite the sources at the end):\n${knowledge.answer}${cites}`;
      }
    }

    const systemMessages = [
      { role: "system" as const, content: SYSTEM_PROMPT },
      { role: "system" as const, content: studentContextBlock },
      ...(knowledgeBlock ? [{ role: "system" as const, content: knowledgeBlock }] : []),
    ];

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          ...systemMessages,
          ...history,
        ],
      }),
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

    await supabaseAdmin.from("educudo_messages").insert({
      conversation_id: conversationId,
      user_id: userId,
      role: "assistant",
      content: reply,
    });

    await supabaseAdmin
      .from("educudo_conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", conversationId)
      .eq("user_id", userId);

    const { data: ids } = await supabaseAdmin
      .from("educudo_messages")
      .select("id,created_at")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: false });
    if (ids && ids.length > 40) {
      const toDelete = ids.slice(40).map((m) => m.id);
      await supabaseAdmin.from("educudo_messages").delete().in("id", toDelete);
    }

    return { reply, conversationId };
  });
