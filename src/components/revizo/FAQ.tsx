import { useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

/** Opening of an answer, used as always-visible preview text. */
function firstLine(answer: string) {
  const sentences = answer.match(/[^.!?]+[.!?]*/g) ?? [answer];
  let line = "";
  for (const s of sentences) {
    line += s;
    if (line.trim().length >= 70) break;
  }
  line = line.trim();
  return line.length > 170 ? `${line.slice(0, 167)}…` : line;
}


export const FAQS = [
  { q: "Who built Revizo?", a: "Revizo is an independent revision platform built by UK students. It's a small team and currently in early beta, so for now we're using a personal inbox for support at kadominique11@gmail.com — a real person (usually the owner) will reply. This'll move to a proper support address soon." },
  { q: "Is Revizo free?", a: "Yes. The dashboard, past papers, flashcards, revision tracker, exam progress and Atlas are all free. Practice papers are an optional paid extra." },
  { q: "Is my data safe?", a: "Yes, and here is exactly what that means. We collect only what the product needs: your email address, the qualification, subjects and exam board you pick, and the study data you create (flashcards, study logs, topic confidence, streaks and any papers you buy). We do not collect your address, school, date of birth, or any payment card details. Sign-in is handled by Clerk, so Revizo never sees or stores your password, and card payments are processed entirely by Stripe. Your study data sits in an encrypted managed Postgres database (encrypted in transit over TLS and at rest) behind row-level security rules, which means every query is checked against your user ID, so no other user, and no unauthenticated visitor, can read your rows. We do not sell data or share it with advertisers. You can export or permanently delete your account from Settings at any time; deletion is completed after a 30-day recovery window. Full detail is in our Privacy Policy and on /security." },
  { q: "Are practice papers leaked exam papers?", a: "No. Every Revizo Practice Paper is original content written by our team from scratch and mapped question-by-question to the published subject specification. We use the public specification, assessment objectives and published mark scheme formats only as structural references, so the paper matches the real thing in question style, command words, mark allocation, tiering and timing, but no question is copied from, or based on, an unreleased exam. We have no access to live exam material, and if we ever received any we would not use it. They are practice papers for revision, they are not predictions of the real exam, and Revizo is not affiliated with, endorsed by or sponsored by AQA, Edexcel/Pearson, OCR, WJEC/Eduqas, CCEA, SQA or Cambridge International." },
  { q: "Do I need an account to use past papers?", a: "No. You can browse and open official past papers without an account. Creating a free account unlocks the personalised dashboard and progress tracking." },
  { q: "How does Atlas help?", a: "Atlas is Revizo's built-in AI study assistant and support agent. It explains topics in plain English, quizzes you, helps you build better exam-style answers, and can escalate account or billing issues to our team." },
  { q: "Which exam boards are supported?", a: "AQA, Edexcel/Pearson, OCR, WJEC, Eduqas, CCEA, SQA and Cambridge International, plus links to their official past paper archives." },
  { q: "Can I delete my account?", a: "Yes, from Settings. Your account is marked for deletion and permanently removed after 30 days. You can sign back in during that window to reactivate." },
  { q: "Are practice papers refundable?", a: "Digital practice papers are non-refundable once unlocked. You can re-download purchased papers from your dashboard at any time." },
];

export function FAQ() {
  const [open, setOpen] = useState<string>("");

  return (
    <section className="relative mx-auto max-w-3xl px-4 sm:px-6 py-16 md:py-20">
      <div className="text-center mb-8">
        <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Frequently asked</h2>
      </div>
      <Accordion
        type="single"
        collapsible
        value={open}
        onValueChange={setOpen}
        className="glass rounded-2xl px-4 sm:px-6"
      >
        {FAQS.map((f, i) => (
          <AccordionItem key={f.q} value={`i${i}`} className="border-white/5">
            <AccordionTrigger className="text-left text-sm sm:text-base font-medium hover:no-underline">
              <span className="block pr-2">
                {f.q}
                {open !== `i${i}` && (
                  <span className="mt-1 block text-xs sm:text-sm font-normal text-muted-foreground leading-relaxed">
                    {firstLine(f.a)}
                  </span>
                )}
              </span>
            </AccordionTrigger>
            <AccordionContent className="text-sm text-muted-foreground leading-relaxed">
              {f.a}
            </AccordionContent>
          </AccordionItem>
        ))}

      </Accordion>
      <p className="mt-6 text-center text-xs text-muted-foreground max-w-xl mx-auto">
        Revizo is independent and is not affiliated with, endorsed by, or sponsored by any exam board.
      </p>
    </section>
  );
}
