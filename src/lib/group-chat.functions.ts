import * as React from "react";
import { render } from "@react-email/components";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { SafeguardingWarningEmail } from "@/lib/email-templates/safeguarding-warning";

const SITE_NAME = "Revizo";
const ROOT_DOMAIN = "examrevizo.online";
const SENDER_DOMAIN = "notify.examrevizo.online";
const FROM_ADDRESS = `${SITE_NAME} Safeguarding <safeguarding@${ROOT_DOMAIN}>`;

// ---------- Moderation ----------
type ModerationResult = {
  flagged: boolean;
  severity: "none" | "low" | "medium" | "high";
  reason: string;
};

async function moderate(content: string): Promise<ModerationResult> {
  const apiKey = process.env.LOVABLE_API_KEY;
  if (!apiKey) return { flagged: false, severity: "none", reason: "" };

  try {
    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          {
            role: "system",
            content:
              "You moderate messages in a UK student study chat (ages 14-19). Flag bullying, harassment, hate speech, sexual content, personal contact info (phone/address), self-harm encouragement, threats, doxxing, sharing leaked exam papers, or links to inappropriate sites. Light banter is OK. Reply ONLY using the classify_message tool.",
          },
          { role: "user", content },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "classify_message",
              description: "Classify a student chat message.",
              parameters: {
                type: "object",
                properties: {
                  flagged: { type: "boolean" },
                  severity: { type: "string", enum: ["none", "low", "medium", "high"] },
                  reason: { type: "string" },
                },
                required: ["flagged", "severity", "reason"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "classify_message" } },
      }),
    });
    if (!res.ok) return { flagged: false, severity: "none", reason: "" };
    const json = (await res.json()) as {
      choices?: Array<{ message?: { tool_calls?: Array<{ function?: { arguments?: string } }> } }>;
    };
    const args = json.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    if (!args) return { flagged: false, severity: "none", reason: "" };
    const parsed = JSON.parse(args) as ModerationResult;
    return parsed;
  } catch (e) {
    console.error("[moderate] error", (e as Error).message);
    return { flagged: false, severity: "none", reason: "" };
  }
}

async function sendSafeguardingEmail(opts: {
  recipient: string;
  recipientName: string | null;
  groupName: string | null;
  reason: string;
  level: "first" | "second" | "final";
}) {
  try {
    const dashboardUrl = `https://${ROOT_DOMAIN}/dashboard`;
    const element = React.createElement(SafeguardingWarningEmail, {
      recipientName: opts.recipientName ?? undefined,
      groupName: opts.groupName ?? undefined,
      reason: opts.reason,
      warningLevel: opts.level,
      guidelinesUrl: `https://${ROOT_DOMAIN}/community-guidelines`,
      dashboardUrl,
      siteName: SITE_NAME,
      siteUrl: `https://${ROOT_DOMAIN}`,
    });
    const html = await render(element);
    const text = await render(element, { plainText: true });
    const messageId = crypto.randomUUID();
    await supabaseAdmin.from("email_send_log").insert({
      message_id: messageId,
      template_name: "safeguarding_warning",
      recipient_email: opts.recipient,
      status: "pending",
    });
    await supabaseAdmin.rpc("enqueue_email", {
      queue_name: "transactional_emails",
      payload: {
        message_id: messageId,
        to: opts.recipient,
        from: FROM_ADDRESS,
        sender_domain: SENDER_DOMAIN,
        subject: `Revizo safeguarding notice (${opts.level} warning)`,
        html,
        text,
        purpose: "transactional",
        label: "safeguarding_warning",
        queued_at: new Date().toISOString(),
      },
    });
  } catch (e) {
    console.error("[safeguarding email] error", (e as Error).message);
  }
}

// ---------- Server functions ----------

export const listChatGroups = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("qualification,exam_board,subjects")
      .eq("id", userId)
      .maybeSingle();
    if (!profile?.qualification || !profile?.exam_board || !profile.subjects?.length) {
      return { groups: [], needsOnboarding: true };
    }
    const { data, error } = await supabaseAdmin
      .from("chat_groups")
      .select("id,name,qualification,subject,exam_board")
      .ilike("qualification", profile.qualification)
      .ilike("exam_board", profile.exam_board)
      .in("subject", profile.subjects)
      .order("subject");
    if (error) throw new Error(error.message);
    return { groups: data ?? [], needsOnboarding: false };
  });

export const listChatMessages = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ groupId: z.string().uuid(), limit: z.number().min(1).max(200).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: allowed } = await supabaseAdmin.rpc("user_matches_group", { _user_id: context.userId, _group_id: data.groupId });
    if (!allowed) throw new Error("Forbidden");

    const { data: messages, error } = await supabaseAdmin
      .from("chat_messages")
      .select("id,group_id,user_id,content,image_path,flagged,visible,created_at")
      .eq("group_id", data.groupId)
      .eq("visible", true)
      .order("created_at", { ascending: false })
      .limit(data.limit ?? 50);
    if (error) throw new Error(error.message);
    const userIds = Array.from(new Set((messages ?? []).map((m) => m.user_id)));
    let profiles: Record<string, { username: string | null; display_name: string | null; avatar_url: string | null }> = {};
    if (userIds.length) {
      const { data: profs } = await supabaseAdmin
        .from("profiles")
        .select("id,username,display_name,avatar_url")
        .in("id", userIds);
      profiles = Object.fromEntries((profs ?? []).map((p) => [p.id, p]));
    }
    return {
      messages: (messages ?? []).reverse().map((m) => ({
        ...m,
        author: profiles[m.user_id] ?? null,
      })),
    };
  });

export const getChatStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    const [{ data: bans }, { data: warnings }] = await Promise.all([
      supabaseAdmin.from("chat_bans").select("banned_until,reason").eq("user_id", userId).order("created_at", { ascending: false }).limit(1),
      supabaseAdmin.from("chat_warnings").select("level,reason,created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(5),
    ]);
    const activeBan = (bans ?? []).find((b) => !b.banned_until || new Date(b.banned_until) > new Date()) ?? null;
    return { activeBan, warnings: warnings ?? [], warningCount: (warnings ?? []).length };
  });

export const sendChatMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        groupId: z.string().uuid(),
        content: z.string().trim().min(1).max(1000),
        imagePath: z
          .string()
          .max(500)
          .regex(/^[0-9a-f-]{36}\/[A-Za-z0-9._\-\/]+$/i, "Invalid image path")
          .optional()
          .nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;

    // Prevent spoofing another user's image by requiring the path to be in the caller's folder.
    if (data.imagePath && !data.imagePath.startsWith(`${userId}/`)) {
      throw new Error("Invalid image path");
    }

    const { data: allowed } = await supabaseAdmin.rpc("user_matches_group", { _user_id: userId, _group_id: data.groupId });
    if (!allowed) throw new Error("Forbidden");


    // Ban check
    const { data: bans } = await supabaseAdmin
      .from("chat_bans")
      .select("banned_until")
      .eq("user_id", userId);
    const banned = (bans ?? []).some((b) => !b.banned_until || new Date(b.banned_until) > new Date());
    if (banned) throw new Error("You are currently banned from group chat.");

    // Moderation
    const mod = await moderate(data.content);
    const flagged = mod.flagged && (mod.severity === "medium" || mod.severity === "high");

    // Insert (user's session RLS ensures membership)
    const { data: inserted, error } = await supabaseAdmin
      .from("chat_messages")
      .insert({
        group_id: data.groupId,
        user_id: userId,
        content: data.content,
        image_path: data.imagePath ?? null,
        flagged,
        flagged_reason: flagged ? mod.reason : null,
        visible: !flagged,
      })
      .select("id,group_id,user_id,content,image_path,flagged,visible,created_at")
      .single();
    if (error) throw new Error(error.message);

    if (flagged) {
      // Count existing warnings to choose level
      const { count } = await supabaseAdmin
        .from("chat_warnings")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId);
      const prior = count ?? 0;
      const level: "first" | "second" | "final" = prior === 0 ? "first" : prior === 1 ? "second" : "final";

      await supabaseAdmin.from("chat_warnings").insert({
        user_id: userId,
        message_id: inserted.id,
        group_id: data.groupId,
        level,
        reason: mod.reason || "Content flagged by moderation",
      });

      // Final → 7-day ban
      if (level === "final") {
        await supabaseAdmin.from("chat_bans").insert({
          user_id: userId,
          reason: "Repeated breach of community guidelines",
          banned_until: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        });
      }

      // Look up email + group name + name for branded email
      const [{ data: authUser }, { data: profile }, { data: group }] = await Promise.all([
        supabaseAdmin.auth.admin.getUserById(userId),
        supabaseAdmin.from("profiles").select("display_name,username").eq("id", userId).maybeSingle(),
        supabaseAdmin.from("chat_groups").select("name").eq("id", data.groupId).maybeSingle(),
      ]);
      const recipient = authUser?.user?.email;
      if (recipient) {
        await sendSafeguardingEmail({
          recipient,
          recipientName: profile?.display_name ?? profile?.username ?? null,
          groupName: group?.name ?? null,
          reason: mod.reason || "Content flagged by moderation",
          level,
        });
      }
      throw new Error(
        level === "final"
          ? "Your message was blocked. This was your final warning — chat access suspended for 7 days."
          : "Your message was blocked for breaching community guidelines. A warning has been recorded.",
      );
    }

    return { message: inserted };
  });

export const getChatImageUploadUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        contentType: z.string().regex(/^image\/(png|jpeg|jpg|webp|gif)$/i),
        ext: z.string().regex(/^(png|jpe?g|webp|gif)$/i),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const path = `${userId}/${crypto.randomUUID()}.${data.ext.toLowerCase()}`;
    const { data: signed, error } = await supabaseAdmin.storage
      .from("chat-images")
      .createSignedUploadUrl(path);
    if (error || !signed) throw new Error(error?.message ?? "Failed to create upload URL");
    return { path, token: signed.token, signedUrl: signed.signedUrl };
  });

export const getChatImageDownloadUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ path: z.string().min(1).max(500) }).parse(d))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    // Allow if the user owns the file (path prefix) OR the image is referenced
    // by a chat_messages row that RLS lets them read (group member, visible).
    const ownsFile = data.path.startsWith(`${userId}/`);
    if (!ownsFile) {
      const { data: msg, error: msgErr } = await supabaseAdmin
        .from("chat_messages")
        .select("id,group_id")
        .eq("image_path", data.path)
        .eq("visible", true)
        .limit(1)
        .maybeSingle();
      if (msgErr || !msg) throw new Error("Forbidden");
      const { data: allowed } = await supabaseAdmin.rpc("user_matches_group", { _user_id: userId, _group_id: msg.group_id });
      if (!allowed) throw new Error("Forbidden");
    }
    const { data: signed, error } = await supabaseAdmin.storage
      .from("chat-images")
      .createSignedUrl(data.path, 300);
    if (error || !signed) throw new Error(error?.message ?? "Failed to sign URL");
    return { url: signed.signedUrl };
  });
