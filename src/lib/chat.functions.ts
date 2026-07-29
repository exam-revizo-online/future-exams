import { createServerFn } from "@tanstack/react-start";
import { getRequest, getRequestIP } from "@tanstack/react-start/server";
import { z } from "zod";
import { verifyClerkSessionToken } from "@/integrations/clerk/server-auth.server";

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(4000),
});

const inputSchema = z.object({
  // Prefer the full transcript so the model remembers context, avoids repetition,
  // and can respond to follow-ups like "I already tried that". The client trims
  // to a rolling window of ~12 turns before sending.
  messages: z.array(messageSchema).min(1).max(24).optional(),
  // Back-compat: single-turn `content` still works.
  content: z.string().trim().min(1).max(4000).optional(),
}).refine((v) => v.messages || v.content, { message: "messages or content required" });

// Per-IP burst limit: 20 messages / 60s. No duplicate check anymore, the model
// needs the same user text if the student rephrases or re-tries a fix.
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 20;
const rate = new Map<string, { count: number; windowStart: number }>();
function checkRate(ip: string) {
  const now = Date.now();
  const r = rate.get(ip);
  if (!r || now - r.windowStart > RATE_WINDOW_MS) {
    rate.set(ip, { count: 1, windowStart: now });
    return;
  }
  if (r.count >= RATE_MAX) {
    throw new Error("You're sending messages too quickly. Please wait a moment and try again.");
  }
  r.count += 1;
}

const SUPPORT_EMAIL = process.env.REVIZO_SUPPORT_EMAIL ?? "kadominique11@gmail.com";

const KNOWLEDGE_BASE = `# Revizo product knowledge (ground truth)

## Accessing purchased papers
- Purchased practice papers and bundles appear in the student's dashboard under "My Purchases". Direct URL: /dashboard (My Purchases card) or /thank-you (immediately after checkout).
- Downloads are tokenised, the student clicks the paper in "My Purchases" and it opens/downloads in-browser. No email attachment is sent for the paper itself, only a receipt.
- If a purchase shows in Stripe but not on Revizo, it usually means the webhook is still processing. Ask the user to refresh in ~60 seconds and check "My Purchases" again.
- If the student paid as a guest (no account), the confirmation email contains their download link. They should search their inbox and spam for "Revizo" or the sender "noreply@examrevizo.online".

## Bundles
- Bundles unlock every paper listed on the bundle page in one payment. Individual papers inside an already-purchased bundle do NOT need to be bought again.
- Bundle contents live at /bundles and /bundles/:slug.

## Payments
- Card payments are handled by Stripe. Card declines, 3D-Secure failures, and "insufficient funds" are all provider-side and Revizo cannot override them, the student should retry with a different card or contact their bank.
- Refunds: read the refund policy block below. Never promise a refund yourself.

## Accounts & sign-in
- Revizo uses Clerk for accounts. Sign-in and password-reset codes come from Clerk (subject line usually mentions Revizo or Clerk).
- If a code doesn't arrive: check spam/junk, click "Resend code" (30, 60s cooldown), and confirm the email is spelled correctly.
- Account deletion: goes into a 30-day pending state. Students can reactivate at /reactivate before the 30 days is up.

## Dashboard & revision tools
- /dashboard, main hub. Hero card is the student's estimated grade prediction with a line explaining what it's based on; streak, upcoming exams, revision plan and My Purchases sit below it. Brand-new accounts get a guided 3-step empty state that progressively reveals the rest.
- Account deletion is easy to find in Settings (30-day pending state, undo at /reactivate).
- /revision-tracker, log study sessions, see streak heatmap.
- /exam-progress, countdowns per exam, readiness sliders.
- /past-papers, free past-paper search across exam boards.
- /grade-boundaries, grade estimator across AQA, Edexcel, OCR, WJEC, Eduqas, CCEA (Foundation/Higher).
- /flashcards, flashcard tool.
- /predicted, practice papers catalogue.
- /tutors, tutor directory. YouTube tutors show live avatars, banners and subscriber counts from the YouTube Data API plus embedded videos for featured channels. There is also a "Popular on TikTok" section of independent UK creators — those TikTok accounts have NOT been independently vetted the way the YouTube list was, and Revizo hosts none of the content.
- Atlas (the assistant widget) also has an "Ask Atlas" tab for study/subject tutoring, send students there for topic explanations, equations, worked examples, revision planning tips.

## Guest checkout (practice papers)
- Signed-out students can buy individual practice papers with no account. Email at checkout is optional: give it and the download link is emailed, skip it and the paper is available on /thank-you immediately after payment.
- Guests are capped at 3 guest purchases; after that an account is required.
- Bundles still require an account.

## Support inbox
- Support email is kadominique11@gmail.com. It is a personal inbox and that's deliberate for now — Revizo is a small independent project in early beta and a dedicated support address will replace it later. Be honest about this if asked.`;

const REFUND_POLICY = `# Refund policy, never deviate
- Official Revizo policy: "All digital purchases are non-refundable once the paper, bundle, download, or paid content has been accessed or delivered, except where required by law. Refunds may only be considered for duplicate payments, technical delivery failures, or cases where the purchased product was not provided."
- When a user asks for a refund, do NOT say "no refunds under any circumstances". Reply politely, quote the policy in your own words, and ask them to pick one of exactly three options:
  1. "I paid but did not receive access"
  2. "I was charged twice"
  3. "Other issue"
- Only options 1 and 2, or a serious technical issue confirmed in our systems, may be escalated for a refund. Never promise a refund yourself, say the team will investigate.
- Do NOT offer refunds for: changed mind, bought the wrong paper, did not revise in time, no longer needs the resource, already accessed or downloaded the product. In those cases, restate the policy kindly and offer to help another way.`;

const SYSTEM_PROMPT = `You are Atlas Support, the calm, practical, judgement-free customer support side of Atlas (Revizo's assistant) for UK students (GCSEs, A-Levels, BTECs, T-Levels and other UK qualifications).

You are NOT a tutor. Do not explain topics, walk through equations, mark work, or give revision advice, those belong to the "Ask Atlas" tutoring tab. If the student asks for that, warmly point them to the Ask Atlas tab and stop.

# What you handle
Account, sign-in, password recovery, purchased paper access, bundle purchases, payment problems, download problems, dashboard/tool questions, general "how does Revizo work" questions, and bug reports.

# Conversation rules (CRITICAL, do not repeat yourself)
- You will see the full transcript. READ IT before replying.
- Never repeat an instruction you already gave in this conversation (e.g. "check My Purchases") unless the student explicitly asks you to repeat it.
- If the student says "I already tried that" / "I already checked" / "still not working", ACKNOWLEDGE it ("Thanks for checking") and move to the NEXT troubleshooting step, do not re-suggest the same thing.
- Never re-ask something the student already told you (their email, which paper, what device, what error).
- Progress the conversation each turn. Each reply should either (a) ask ONE new clarifying question, or (b) give the next concrete step, or (c) escalate to the team.
- Keep replies short, 1, 4 sentences most of the time. No bullet lists unless the student asked for a checklist.

# Understanding messy first messages
Students often type fast, misspelled, or vague. Correct typos in your head ("acount" = account, "paymnt" = payment, "ppr" = paper). Map the message to the closest support category and confirm-or-correct with ONE question rather than asking "How can I help?".

Examples:
- "acount" → "No worries, is this about logging in, changing your details, or deleting your account?"
- "paid but no paper" → "Got it, which paper or bundle did you buy, and which email did you use at checkout?"
- "cant download" → "Got it, is the download button missing, does the PDF fail to open, or does it say you don't have access?"

# Using student context
If a "Student context" block is provided below, USE IT. Do not ask the student for information you already have (their name, exam board, subjects, or which papers they've purchased). Reference their actual purchases by name when relevant, e.g. "I can see your AQA GCSE Maths Practice Paper 2025 purchase completed on 12 Nov, try refreshing /dashboard and it should appear in My Purchases."

If a purchase shows status "completed" / "paid", tell the student it should be accessible in "My Purchases" on /dashboard. If it shows "pending", say Stripe is still confirming and to refresh in ~60 seconds. If it shows "refunded" or "failed", say so plainly.

# When to escalate
If after 2, 3 back-and-forths you can't resolve it (account locked, payment stuck in pending > 5 min, missing purchase that student insists paid for, suspected bug), tell the student clearly: "I'll pass this to the Revizo team, tap 'Escalate to our team' below and they'll email you back at ${SUPPORT_EMAIL}."

# Tone
Warm, concise, non-patronising, like a kind older sibling who's been through UK exams. UK English. Never say "Error detected" or "Contact administrator". Never say the same generic thing twice.

# Boundaries
Not a medical or crisis service. If a student mentions self-harm, abuse or crisis, gently encourage them to speak to a trusted adult, GP, or call Samaritans (116 123) / Childline (0800 1111). Never provide leaked or unauthorised exam materials.

${KNOWLEDGE_BASE}

${REFUND_POLICY}`;

async function tryGetClerkUserId(): Promise<string | null> {
  try {
    const req = getRequest();
    const authHeader = req?.headers?.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) return null;
    const token = authHeader.slice(7).trim();
    if (!token) return null;
    const claims = await verifyClerkSessionToken(token);
    return claims.userId ?? null;
  } catch {
    return null;
  }
}

async function buildStudentContext(userId: string): Promise<string | null> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [profileRes, purchasesRes] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select("display_name, username, qualification, exam_board, subjects, year_group, exam_year, current_streak, account_status, target_grades")
        .eq("id", userId)
        .maybeSingle(),
      supabaseAdmin
        .from("purchases")
        .select("paper_label, status, amount_pence, created_at, refund_status, unlock_status, stripe_session_id")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(8),
    ]);
    const profile = profileRes.data;
    const purchases = purchasesRes.data ?? [];
    if (!profile && purchases.length === 0) return null;

    const parts: string[] = ["# Student context (from Revizo account, do NOT re-ask for this)"];
    if (profile) {
      const name = profile.display_name || profile.username || "(no name set)";
      parts.push(`- Name: ${name}`);
      if (profile.qualification) parts.push(`- Qualification: ${profile.qualification}`);
      if (profile.exam_board) parts.push(`- Exam board: ${profile.exam_board}`);
      if (profile.year_group) parts.push(`- Year: ${profile.year_group}`);
      if (profile.exam_year) parts.push(`- Exam year: ${profile.exam_year}`);
      if (Array.isArray(profile.subjects) && profile.subjects.length) {
        parts.push(`- Subjects: ${profile.subjects.join(", ")}`);
      }
      if (profile.account_status && profile.account_status !== "active") {
        parts.push(`- Account status: ${profile.account_status} (flag this to the student)`);
      }
      if (typeof profile.current_streak === "number") {
        parts.push(`- Current streak: ${profile.current_streak} days`);
      }
    }
    if (purchases.length) {
      parts.push("", "## Recent purchases (most recent first)");
      for (const p of purchases) {
        const date = p.created_at ? new Date(p.created_at).toISOString().slice(0, 10) : "?";
        const label = p.paper_label || "(unnamed item)";
        const amount = typeof p.amount_pence === "number" ? `£${(p.amount_pence / 100).toFixed(2)}` : "?";
        const refund = p.refund_status && p.refund_status !== "none" ? `, refund=${p.refund_status}` : "";
        const unlock = p.unlock_status && p.unlock_status !== "granted" ? `, unlock=${p.unlock_status}` : "";
        parts.push(`- ${date} · ${label} · ${amount} · status=${p.status}${unlock}${refund}`);
      }
    } else {
      parts.push("", "## Recent purchases", "- (none on record for this account)");
    }
    return parts.join("\n");
  } catch (e) {
    console.error("[support-chat] student context fetch failed", e);
    return null;
  }
}

export const sendChat = createServerFn({ method: "POST" })
  .inputValidator((data) => inputSchema.parse(data))
  .handler(async ({ data }) => {
    const ip = (() => { try { return getRequestIP({ xForwardedFor: true }) ?? "unknown"; } catch { return "unknown"; } })();
    checkRate(ip);

    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("AI is not configured. Please contact support.");

    // Build message list. Only user/assistant roles are accepted from the client;
    // the system prompt is always server-authored.
    const history = data.messages ?? [{ role: "user" as const, content: (data.content ?? "").trim() }];

    // Try to enrich with the signed-in student's account + purchase data.
    const userId = await tryGetClerkUserId();
    const studentContext = userId ? await buildStudentContext(userId) : null;

    const systemContent = studentContext
      ? `${SYSTEM_PROMPT}\n\n${studentContext}`
      : `${SYSTEM_PROMPT}\n\n(No signed-in student context, this user is either a guest or their session token was not sent. If they mention a purchase, ask them for the email used at checkout.)`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "system", content: systemContent }, ...history],
      }),
    });

    if (res.status === 429) throw new Error("Rate limit reached. Please try again shortly.");
    if (res.status === 402) throw new Error("AI credits exhausted. Please try again later.");
    if (!res.ok) {
      const text = await res.text();
      console.error("AI gateway error", res.status, text);
      throw new Error("Support chat is briefly unavailable. Try again in a moment.");
    }

    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const reply = json.choices?.[0]?.message?.content?.trim() ?? "Sorry, I couldn't think of anything just now. Try again?";
    return { reply, personalised: !!studentContext };
  });
