export type AtlasReplyEvent =
  | { type: "meta"; conversationId: string }
  | { type: "delta"; text: string }
  | { type: "error"; message: string }
  | { type: "done" };

export function atlasFailureMessage(code?: string): string {
  if (code === "payment_required") return "Atlas is temporarily unavailable while Revizo's AI credits are restored. You can still contact our team in the Support tab.";
  if (code === "rate_limited") return "Atlas is busy right now. Please try again shortly, or contact our team in the Support tab.";
  return "Atlas couldn't finish that reply. Please try again or contact our team in the Support tab.";
}

function parseEvent(line: string): AtlasReplyEvent {
  const value: unknown = JSON.parse(line);
  if (typeof value !== "object" || value === null || !("type" in value)) throw new Error("Invalid Atlas reply");
  if (value.type === "done") return { type: "done" };
  if (value.type === "delta" && "text" in value && typeof value.text === "string") return { type: "delta", text: value.text };
  if (value.type === "meta" && "conversationId" in value && typeof value.conversationId === "string") return { type: "meta", conversationId: value.conversationId };
  if (value.type === "error" && "message" in value && typeof value.message === "string") return { type: "error", message: value.message };
  throw new Error("Invalid Atlas reply");
}

/** Read every frame, including the final one when no newline is sent. */
export async function* readAtlasReply(body: ReadableStream<Uint8Array>): AsyncGenerator<AtlasReplyEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let answered = false;
  let terminal = false;
  try {
    while (!terminal) {
      const { value, done } = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = done ? "" : (lines.pop() ?? "");
      for (const line of lines) {
        if (!line.trim()) continue;
        const event = parseEvent(line);
        if (event.type === "delta" && event.text.trim()) answered = true;
        if (event.type === "error") terminal = true;
        if (event.type === "done") {
          terminal = true;
          if (!answered) yield { type: "error", message: atlasFailureMessage() };
        }
        yield event;
        if (terminal) break;
      }
      if (done) break;
    }
    if (!terminal) yield { type: "error", message: atlasFailureMessage() };
  } finally {
    reader.releaseLock();
  }
}