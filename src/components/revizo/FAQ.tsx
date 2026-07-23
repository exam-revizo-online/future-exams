import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const FAQS = [
  { q: "Who built Revizo?", a: "Revizo is an independent revision platform built by UK students. It's a small team, currently in early beta, email kadominique11@gmail.com and a real person will reply." },
  { q: "Is Revizo free?", a: "Yes. The dashboard, past papers, flashcards, revision tracker, exam progress and Atlas are all free. Practice papers are an optional paid extra." },
  { q: "Is my data safe?", a: "Sign-in is handled by Clerk (passwords are never seen by Revizo). Your study data lives in an encrypted managed database and only you can read it. See /security for details." },
  { q: "Are practice papers leaked exam papers?", a: "No, absolutely not. Practice papers are written by Revizo using the official spec and mark scheme as structural references. They are practice papers, not real exam papers, and they are not endorsed by any exam board." },
  { q: "Do I need an account to use past papers?", a: "No. You can browse and open official past papers without an account. Creating a free account unlocks the personalised dashboard and progress tracking." },
  { q: "How does Atlas help?", a: "Atlas is Revizo's built-in AI study assistant and support agent. It explains topics in plain English, quizzes you, helps you build better exam-style answers, and can escalate account or billing issues to our team." },
  { q: "Which exam boards are supported?", a: "AQA, Edexcel/Pearson, OCR, WJEC, Eduqas, CCEA, SQA and Cambridge International, plus links to their official past paper archives." },
  { q: "Can I delete my account?", a: "Yes, from Settings. Your account is marked for deletion and permanently removed after 30 days. You can sign back in during that window to reactivate." },
  { q: "Are practice papers refundable?", a: "Digital practice papers are non-refundable once unlocked. You can re-download purchased papers from your dashboard at any time." },
];

export function FAQ() {
  return (
    <section className="relative mx-auto max-w-3xl px-4 sm:px-6 py-16 md:py-20">
      <div className="text-center mb-8">
        <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Frequently asked</h2>
      </div>
      <Accordion type="single" collapsible className="glass rounded-2xl px-4 sm:px-6">
        {FAQS.map((f, i) => (
          <AccordionItem key={f.q} value={`i${i}`} className="border-white/5">
            <AccordionTrigger className="text-left text-sm sm:text-base font-medium hover:no-underline">
              {f.q}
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
