import { createFileRoute } from "@tanstack/react-router";
import { verifyClerkSessionToken } from "@/integrations/clerk/server-auth.server";

/**
 * EduOwl Text-to-Speech endpoint.
 *
 * Server-side proxy to ElevenLabs so the API key never touches the client.
 * The provider is intentionally isolated: swap `synthesize` with any other
 * TTS vendor and the client contract stays the same.
 */

const DEFAULT_VOICE_ID = "JBFqnCBsd6RMkjVDRZzb"; // George — warm British
const DEFAULT_MODEL = "eleven_multilingual_v2";
const MAX_CHARS = 2000;

async function synthesizeElevenLabs(text: string): Promise<ArrayBuffer> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) throw new Error("ElevenLabs is not connected");
  const voiceId = process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE_ID;
  const modelId = process.env.ELEVENLABS_MODEL_ID || DEFAULT_MODEL;

  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text,
        model_id: modelId,
        voice_settings: {
          stability: 0.55,
          similarity_boost: 0.8,
          style: 0.35,
          use_speaker_boost: true,
          speed: 0.97,
        },
      }),
    },
  );

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`TTS failed [${res.status}]: ${detail}`);
  }
  return res.arrayBuffer();
}

/** Strip markdown so the voice sounds natural. */
function cleanForSpeech(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_#>~]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_CHARS);
}

export const Route = createFileRoute("/api/eduowl/tts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const auth = request.headers.get("authorization") ?? "";
          const token = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
          if (!token) return new Response("Unauthorized", { status: 401 });
          try {
            await verifyClerkSessionToken(token);
          } catch {
            return new Response("Unauthorized", { status: 401 });
          }

          const body = (await request.json().catch(() => null)) as
            | { text?: unknown }
            | null;
          const raw = typeof body?.text === "string" ? body.text : "";
          const text = cleanForSpeech(raw);
          if (!text) return new Response("Empty text", { status: 400 });

          const audio = await synthesizeElevenLabs(text);
          return new Response(audio, {
            status: 200,
            headers: {
              "Content-Type": "audio/mpeg",
              "Cache-Control": "private, max-age=86400",
            },
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : "TTS failed";
          console.error("[eduowl/tts]", msg);
          return new Response(msg, { status: 502 });
        }
      },
    },
  },
});
