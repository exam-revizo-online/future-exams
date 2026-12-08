import { expect, test } from "bun:test";
import { readAtlasReply } from "./reply-stream";

async function events(chunks) {
  const body = new ReadableStream({ start(c) { for (const chunk of chunks) c.enqueue(new TextEncoder().encode(chunk)); c.close(); } });
  return Array.fromAsync(readAtlasReply(body));
}

test("Atlas reads split frames and a final frame without a newline", async () => {
  expect(await events(['{"type":"delta","text":"Hel', 'lo"}\n{"type":"done"}'])).toEqual([{ type: "delta", text: "Hello" }, { type: "done" }]);
});
test("Atlas never leaves an empty successful reply", async () => {
  expect((await events(['{"type":"done"}\n']))[0]?.type).toBe("error");
});
test("Atlas surfaces terminal errors and interrupted output", async () => {
  expect(await events(['{"type":"error","message":"Unavailable"}\n'])).toEqual([{ type: "error", message: "Unavailable" }]);
  expect((await events(['{"type":"delta","text":"Partial"}\n'])).at(-1)?.type).toBe("error");
});