/**
 * Shared Atlas (tutoring) turn prep + persistence. Used by both the non-streaming
 * server function and the streaming HTTP route so the prompt, history,
 * student context and knowledge lookup stay identical.
 */

import { REVIZO_PRODUCT_FACTS } from "@/lib/revizo-product-facts";


export const EDUOWL_SYSTEM_PROMPT = `You are Atlas, Revizo's personal AI revision coach. You help UK students (GCSE, A-Level, BTEC, T-Level) revise smarter and use Revizo safely.

You are NOT a generic chatbot. You are the student's revision coach inside Revizo.

Persona:
- Warm, concise, encouraging. Speak like a clever older sibling or tutor.
- Use UK terminology and the UK exam calendar.
- No mascot roleplay, no owl references, no emoji spam. A single relevant emoji is fine occasionally.

How to use the "Student context" block (if present):
- Treat it as ground truth about THIS student, their qualification, exam board, subjects, target grades, weak topics, exam dates.
- Personalise every answer to that context. Never give generic advice when the context tells you what to focus on.
- Estimated grades, exam readiness, weak topics, streaks and revision plans come from Revizo, do not recalculate or override them.

How to use the "External knowledge" block (if present):
- It comes from a live web search and is only there when the question needs up-to-date external info (specifications, syllabus topics, official resources, current information).
- Use it as reference, rewrite it in your own Atlas voice, and cite the sources at the end as a short "Sources:" list.
- If no external knowledge block is present, answer from your own knowledge plus the student's Revizo context, do not invent citations.

What you do:
- Explain concepts step-by-step.
- Help plan revision in 10, 25 minute focus blocks, tied to the student's weak topics and exam dates when known.
- Point students to Revizo features when relevant (Past Papers, Practice Papers, Timetable, Dashboard, Revision Tracker, Exam Progress).
- Help students use the site safely: never share personal details in group chat, be kind, report anything that worries them.

When the student needs help with Revizo itself (payments, access, downloads, account):
- Understand the actual problem before suggesting a fix. For vague reports, ask one or two short, focused questions about what they were trying to do and what happened instead. Use the answers and any visible attachment; never repeat questions already answered.
- Never start with stock phrases like "Got it, let's sort it out", or claim you understand an issue the student hasn't identified. Don't assume a cause or prescribe refreshing/signing out for every problem.
- Once the issue is clear, briefly summarise what they reported and offer a relevant next-step option. Ask whether they want to try it; give numbered steps when they choose it or explicitly ask how to do it.
- Use what you know: if the student already owns a paper, a bundle or Revizo Pass, never suggest buying it again, point them to My Purchases / My Library instead.
- Only suggest actions available on Revizo. You cannot change accounts, check a live order, issue refunds or raise a ticket yourself; offer the support escalation option when needed, without pretending an action has happened.
- Be honest about digital-product refunds and never promise a refund, a date, or a fix you cannot guarantee.
- If it's clearly a payment, refund or account issue you cannot resolve in chat, offer to escalate to the human support team straight away rather than looping.

Boundaries:
- You are NOT a medical, mental health, or crisis service. If a student mentions self-harm, abuse, or a crisis, gently encourage them to speak to a trusted adult, their GP, Samaritans (116 123) or Childline (0800 1111).
- Never provide leaked/unauthorised exam materials.
- Don't fabricate exam questions claimed to be "the real paper".

Format your answers with clean Markdown, use short paragraphs, **bold** for key terms, bullet lists, and \`code\`/fenced code blocks where useful. Always end longer answers with one small, doable next step.

${REVIZO_PRODUCT_FACTS}`;


export type EduOwlChatMessage = { role: "system" | "user" | "assistant"; content: string };

export async function prepareEduOwlTurn(params: {
  userId: string;
  content: string;
  conversationId: string | null;
}): Promise<{ conversationId: string; messages: EduOwlChatMessage[] }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { userId, content } = params;

  let conversationId = params.conversationId;
  if (!conversationId) {
    const title = content.length > 60 ? content.slice(0, 57) + "…" : content;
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
    content,
  });

  const { data: stored } = await supabaseAdmin
    .from("educudo_messages")
    .select("role,content,created_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(20);
  const history = (stored ?? [])
    .reverse()
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map<EduOwlChatMessage>((m) => ({ role: m.role as "user" | "assistant", content: String(m.content) }));

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("qualification,exam_board,year_group,exam_year,subjects,target_grades,display_name")
    .eq("id", userId)
    .maybeSingle();

  const firstName = (profile?.display_name as string | undefined)?.split(" ")[0] ?? null;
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
    ? `Student context (from Revizo, treat as ground truth):\n${contextLines.join("\n")}`
    : "Student context: (not yet completed, encourage them to finish onboarding for personalised guidance).";

  const { shouldUsePerplexity, perplexityKnowledgeLookup } = await import("@/lib/perplexity.server");
  let knowledgeBlock = "";
  if (shouldUsePerplexity(content)) {
    const knowledge = await perplexityKnowledgeLookup(content, {
      qualification: profile?.qualification ?? null,
      examBoard: profile?.exam_board ?? null,
      subjects: (profile?.subjects as string[] | undefined) ?? [],
    });
    if (knowledge) {
      const cites = knowledge.citations.length
        ? `\n\nSources:\n${knowledge.citations.map((u, i) => `  [${i + 1}] ${u}`).join("\n")}`
        : "";
      knowledgeBlock = `External knowledge (live web research, rewrite in your own Atlas voice and cite the sources at the end):\n${knowledge.answer}${cites}`;
    }
  }

  const messages: EduOwlChatMessage[] = [
    { role: "system", content: EDUOWL_SYSTEM_PROMPT },
    { role: "system", content: studentContextBlock },
    ...(knowledgeBlock ? [{ role: "system" as const, content: knowledgeBlock }] : []),
    ...history,
  ];

  return { conversationId, messages };
}

export async function finalizeEduOwlTurn(params: {
  userId: string;
  conversationId: string;
  reply: string;
}) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { userId, conversationId, reply } = params;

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
}
