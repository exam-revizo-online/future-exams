import { test, expect } from "bun:test";
import { supportConversationStage } from "./support-conversation";

test("selecting a support category is not an explanation of the user's issue", () => {
  expect(supportConversationStage([])).toBe("clarify");
  expect(supportConversationStage([{ role: "assistant", content: "Which paper are you opening?" }])).toBe("clarify");
});

test("assesses the actual problem after the user has answered, not after empty input", () => {
  expect(supportConversationStage([{ role: "user", content: "   " }])).toBe("clarify");
  expect(supportConversationStage([
    { role: "user", content: "My Maths paper won't open." },
    { role: "assistant", content: "What do you see when you open it?" },
    { role: "user", content: "It says preparing on my iPhone." },
  ])).toBe("assess");
});