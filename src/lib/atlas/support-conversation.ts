export type SupportCategory = "account" | "payment" | "technical" | "purchase_access" | "other";

export const SUPPORT_OPENING_QUESTIONS: Record<SupportCategory, string> = {
  account: "Are you trying to sign in, reset your password, or change your account? What happens when you try?",
  payment: "Is this about a payment that failed, an unexpected charge, or a refund request? What happened? Please don't share card details.",
  purchase_access: "Which subject and paper are you trying to open? Do you see a preparing message, an error, or no download button?",
  technical: "Which page or button were you using, and what happened instead of what you expected? You can attach a screenshot if there's an error.",
  other: "What are you trying to do on Revizo, and what's getting in your way?",
};

// Category-selection greetings are assistant messages, not evidence that the
// user has explained their issue. The first real turn must clarify it first.
export function supportConversationStage(history: ReadonlyArray<{ role: string; content: string }>): "clarify" | "assess" {
  return history.some((message) => message.role === "user" && message.content.trim().length > 0)
    ? "assess"
    : "clarify";
}

export function supportTurnInstruction(history: ReadonlyArray<{ role: string; content: string }>): string {
  return supportConversationStage(history) === "clarify"
    ? "This is the user's first description of the issue. Ask one or two focused diagnostic questions before giving troubleshooting steps or suggesting an option. If an attachment or their message already answers a question, ask only about the missing detail. Do not lead with a fix."
    : "Use the user's previous answers to assess the actual issue. If essential details are still missing, ask a focused follow-up, without repeating answered questions. Otherwise briefly summarise what they reported, offer one relevant next-step option and ask whether they want to try it. Acknowledge explicit requests for human help or reports that the issue is resolved instead of continuing diagnosis.";
}