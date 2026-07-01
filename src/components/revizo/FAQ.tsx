import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const FAQS = [
  { q: "Is Revizo free?", a: "Yes. You can browse past papers, use the free dashboard preview, and access core revision tools without paying. Some resources — like AI-predicted papers — are one-off paid unlocks." },
  { q: "Do I need an account to use past papers?", a: "No. You can browse and open official past papers without an account. Creating a free account lets you save filters, track progress, and unlock the dashboard." },
  { q: "Are predicted papers official exam board papers?", a: "No. Revizo predicted papers are independently written by Revizo for revision practice. They are not produced, endorsed, or sponsored by any exam board." },
  { q: "How does EduOwl help?", a: "EduOwl is Revizo's AI study buddy. It explains topics in plain English, quizzes you, and helps you build better exam-style answers." },
  { q: "Which exam boards are supported?", a: "AQA, Edexcel/Pearson, OCR, WJEC, Eduqas, CCEA, SQA and Cambridge International — plus links to their official past paper archives." },
  { q: "Can I use Revizo for GCSE, A-Level, BTEC and T-Level?", a: "Yes. Revizo covers GCSE, AS-Level, A-Level, BTEC, T-Level, Functional Skills, Cambridge Nationals/Technicals, EPQ, Core Maths, International A-Level, Scottish Highers and IB Diploma." },
  { q: "Can I track my revision progress?", a: "Yes. The dashboard shows subject progress, streaks, upcoming exams and recommended next steps." },
  { q: "Are predicted papers refundable?", a: "No. Digital predicted papers are non-refundable once unlocked. You can re-download purchased papers from your dashboard at any time." },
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
        Predicted papers are Revizo-created resources written for revision practice only.
      </p>
    </section>
  );
}
