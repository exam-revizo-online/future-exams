import { createFileRoute } from "@tanstack/react-router";

// Public sample-paper generator. Returns a small watermarked PDF (cover +
// two example question pages) so shoppers can inspect Revizo Practice Paper
// quality without ever seeing the paid content. Never returns the full paper.
export const Route = createFileRoute("/api/public/sample-paper/$subject")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const subject = decodeURIComponent(params.subject).slice(0, 64);
        const pdfLib = await import("pdf-lib");
        const { PDFDocument, StandardFonts, rgb, degrees } = pdfLib;
        const { getCoverBytes, resolveCoverKey } = await import("@/assets/paper-covers");

        const key = resolveCoverKey(subject);
        if (!key) return new Response("Unknown subject", { status: 404 });

        const pdf = await PDFDocument.create();
        const font = await pdf.embedFont(StandardFonts.Helvetica);
        const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
        const W = 595;
        const H = 842;

        // Page 1: official cover with sample band overlay.
        const coverBytes = getCoverBytes(subject);
        if (coverBytes) {
          const img = await pdf.embedJpg(coverBytes);
          const cover = pdf.addPage([W, H]);
          const scale = Math.max(W / img.width, H / img.height);
          const w = img.width * scale;
          const h = img.height * scale;
          cover.drawImage(img, { x: (W - w) / 2, y: (H - h) / 2, width: w, height: h });
          cover.drawRectangle({ x: 0, y: 110, width: W, height: 62, color: rgb(0, 0, 0), opacity: 0.72 });
          const label = "SAMPLE PREVIEW";
          const tw = bold.widthOfTextAtSize(label, 26);
          cover.drawText(label, { x: (W - tw) / 2, y: 138, size: 26, font: bold, color: rgb(1, 1, 1) });
          const sub = "Not the Full Paper";
          const sw = font.widthOfTextAtSize(sub, 12);
          cover.drawText(sub, { x: (W - sw) / 2, y: 118, size: 12, font, color: rgb(1, 1, 1) });
        }

        const questionsBySubject = getSampleQuestions(key);
        for (let i = 0; i < 2; i++) {
          const page = pdf.addPage([W, H]);
          drawSamplePage(page, font, bold, subject, questionsBySubject, i + 1, rgb, degrees);
        }

        const bytes = await pdf.save();
        return new Response(new Blob([bytes as BlobPart], { type: "application/pdf" }), {
          status: 200,
          headers: {
            "content-disposition": `inline; filename="revizo-${key}-sample.pdf"`,
            "cache-control": "public, max-age=3600",
            "x-robots-tag": "noindex",
          },
        });
      },
    },
  },
});

type PdfPage = import("pdf-lib").PDFPage;
type PdfFont = import("pdf-lib").PDFFont;

function drawSamplePage(
  page: PdfPage,
  font: PdfFont,
  bold: PdfFont,
  subject: string,
  questions: { number: string; text: string; marks: number }[],
  pageNum: number,
  rgb: typeof import("pdf-lib").rgb,
  degrees: typeof import("pdf-lib").degrees,
) {
  const W = 595;
  const H = 842;
  const M = 60;

  // Header
  page.drawText("REVIZO PRACTICE PAPER", { x: M, y: H - M, size: 8, font: bold, color: rgb(0.46, 0.48, 0.56) });
  page.drawText(`${subject} · Sample Preview`, { x: M, y: H - M - 16, size: 14, font: bold, color: rgb(0.10, 0.12, 0.22) });
  page.drawLine({ start: { x: M, y: H - M - 26 }, end: { x: W - M, y: H - M - 26 }, thickness: 0.5, color: rgb(0.82, 0.84, 0.90) });

  // Questions
  let y = H - M - 56;
  const start = pageNum === 1 ? 0 : Math.min(2, questions.length - 1);
  const end = Math.min(questions.length, start + 2);
  // Real exam papers keep a dedicated right-hand marks column. Reserve it so
  // the question text can never wrap underneath / collide with "[2 marks]".
  const NUM_W = 32;          // "Q1." gutter
  const MARKS_COL_W = 66;    // reserved right-hand marks column
  const textX = M + NUM_W;
  const textW = W - M * 2 - NUM_W - MARKS_COL_W;
  for (let i = start; i < end; i++) {
    const q = questions[i];
    page.drawText(`Q${q.number}.`, { x: M, y, size: 12, font: bold, color: rgb(0.10, 0.12, 0.22) });
    const lines = wrapText(q.text, font, 11, textW);
    let ly = y;
    for (const line of lines) {
      page.drawText(line, { x: textX, y: ly, size: 11, font, color: rgb(0.10, 0.12, 0.22) });
      ly -= 16;
    }
    const marksLabel = `[${q.marks} mark${q.marks === 1 ? "" : "s"}]`;
    const mw = bold.widthOfTextAtSize(marksLabel, 10);
    page.drawText(marksLabel, { x: W - M - mw, y, size: 10, font: bold, color: rgb(0.35, 0.40, 0.55) });
    y = ly - 12;


    // Ruled working-out box
    const boxH = 120;
    page.drawRectangle({ x: M, y: y - boxH, width: W - M * 2, height: boxH, borderColor: rgb(0.82, 0.84, 0.90), borderWidth: 0.5 });
    for (let ry = y - 22; ry >= y - boxH + 10; ry -= 24) {
      page.drawLine({ start: { x: M + 8, y: ry }, end: { x: W - M - 8, y: ry }, thickness: 0.3, color: rgb(0.86, 0.88, 0.92) });
    }
    y -= boxH + 24;
  }

  // "Purchase to unlock" strip on the last preview page
  if (pageNum === 2) {
    page.drawRectangle({ x: M, y: 90, width: W - M * 2, height: 54, color: rgb(0.95, 0.97, 1), borderColor: rgb(0.60, 0.72, 0.94), borderWidth: 0.6 });
    page.drawText("Purchase to unlock the complete Practice Paper and mark scheme.", {
      x: M + 14, y: 120, size: 11, font: bold, color: rgb(0.10, 0.20, 0.55),
    });
    page.drawText("Full paper: 80 marks · complete question set · detailed mark scheme with model answers.", {
      x: M + 14, y: 104, size: 9, font, color: rgb(0.35, 0.40, 0.55),
    });
  }

  // Diagonal watermark
  const wm = "SAMPLE PREVIEW · NOT THE FULL PAPER";
  const wmSize = 30;
  page.drawText(wm, {
    x: 60, y: 320, size: wmSize, font: bold,
    color: rgb(0.75, 0.78, 0.86), opacity: 0.28, rotate: degrees(30),
  });
  page.drawText("REVIZO", {
    x: 220, y: 460, size: 72, font: bold,
    color: rgb(0.78, 0.82, 0.90), opacity: 0.10, rotate: degrees(30),
  });

  // Footer
  page.drawText(`Sample preview · Page ${pageNum} of 2 · Revizo`, {
    x: M, y: 40, size: 8, font, color: rgb(0.5, 0.5, 0.55),
  });
}

function wrapText(text: string, font: PdfFont, size: number, width: number): string[] {
  const out: string[] = [];
  const words = text.split(" ");
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (font.widthOfTextAtSize(test, size) > width && cur) { out.push(cur); cur = w; }
    else cur = test;
  }
  if (cur) out.push(cur);
  return out;
}

function getSampleQuestions(key: string): { number: string; text: string; marks: number }[] {
  switch (key) {
    case "maths": return [
      { number: "1", text: "Simplify fully: (3x^2 y) x (4x y^3). Show each step of your working.", marks: 2 },
      { number: "2", text: "Solve the simultaneous equations 2x + 3y = 12 and 4x - y = 10. Show all working.", marks: 4 },
      { number: "3", text: "A cone has base radius 6 cm and slant height 10 cm. Calculate the total surface area in terms of pi.", marks: 4 },
    ];
    case "english": return [
      { number: "1", text: "Read lines 1 to 8 of the extract. List four things you learn about the setting from this section.", marks: 4 },
      { number: "2", text: "How does the writer use language here to describe the storm? Refer to specific words and phrases.", marks: 8 },
      { number: "3", text: "Write the opening of a short story that begins with the sentence: 'The lights went out just after midnight.'", marks: 24 },
    ];
    case "biology": return [
      { number: "1", text: "Describe how the structure of the small intestine is adapted for the efficient absorption of nutrients.", marks: 4 },
      { number: "2", text: "Explain how a vaccine causes the immune system to produce antibodies against a specific pathogen.", marks: 6 },
      { number: "3", text: "A student investigated the effect of temperature on the rate of enzyme activity. Describe a suitable method.", marks: 6 },
    ];
    case "chemistry": return [
      { number: "1", text: "Balance the following equation: __ Al + __ O2 -> __ Al2O3.", marks: 2 },
      { number: "2", text: "Calculate the number of moles in 24 g of magnesium. Give your answer to 2 significant figures. (Ar of Mg = 24)", marks: 3 },
      { number: "3", text: "Explain, in terms of bonding, why sodium chloride has a high melting point and conducts electricity when molten.", marks: 6 },
    ];
    case "physics": return [
      { number: "1", text: "Calculate the kinetic energy of a 1500 kg car travelling at 20 m/s. Give the unit.", marks: 3 },
      { number: "2", text: "A student stretches a spring. Describe an experiment to investigate how force affects extension. Include how to make the results reliable.", marks: 6 },
      { number: "3", text: "Explain how a step-down transformer reduces the voltage of an alternating current supply.", marks: 4 },
    ];
    case "geography": return [
      { number: "1", text: "Study Figure 1 (a photograph of a coastal landform). Identify the landform and describe its main features.", marks: 3 },
      { number: "2", text: "Using a named example, explain the causes of an earthquake in a tectonically active area.", marks: 6 },
      { number: "3", text: "'Urbanisation in LICs and NEEs creates more opportunities than challenges.' To what extent do you agree? Use case study evidence.", marks: 9 },
    ];
    case "computer_science": return [
      { number: "1", text: "Convert the denary number 156 to 8-bit binary. Show your working.", marks: 2 },
      { number: "2", text: "Describe the fetch-decode-execute cycle carried out by the CPU.", marks: 6 },
      { number: "3", text: "Write an algorithm, using pseudocode, that inputs 10 numbers and outputs the largest.", marks: 5 },
    ];
    case "history": return [
      { number: "1", text: "Study Source A. What can you infer from Source A about attitudes towards factory work in 19th-century Britain?", marks: 4 },
      { number: "2", text: "Explain two consequences of the Treaty of Versailles for Germany between 1919 and 1923.", marks: 8 },
      { number: "3", text: "'The main reason for the outbreak of the English Civil War in 1642 was religion.' How far do you agree? Explain your answer.", marks: 16 },
    ];
    case "english_literature": return [
      { number: "1", text: "Read the extract from Act 1 of the play. Starting with this extract, write about how the playwright presents ambition as a destructive force. Refer to the extract and the play as a whole.", marks: 30 },
      { number: "2", text: "How does the writer of your studied 19th-century novel use setting to reveal a character's state of mind? Refer closely to the extract and elsewhere in the novel.", marks: 30 },
      { number: "3", text: "Compare how two poems from the anthology present the effects of conflict on ordinary people.", marks: 8 },
    ];
    case "religious_studies": return [
      { number: "1", text: "Explain two ways in which belief in life after death influences Christians today. Refer to sacred writings or another source of Christian belief and teaching in your answer.", marks: 5 },
      { number: "2", text: "Explain two contrasting Muslim beliefs about the nature of Allah.", marks: 4 },
      { number: "3", text: "'Religious believers should always forgive.' Evaluate this statement, giving reasoned arguments for and against and referring to religious teaching.", marks: 12 },
    ];
    case "french": return [
      { number: "1", text: "Read the passage about Lucie's summer job. Answer the questions in English: (a) Where does Lucie work? (b) Give two things she dislikes about the job.", marks: 3 },
      { number: "2", text: "Translate the following passage from French into English: 'Je vais au college en bus parce que ma maison est loin. Hier, je suis arrive en retard et le prof etait fache.'", marks: 9 },
      { number: "3", text: "Ecrivez environ 150 mots en francais sur vos vacances ideales. Mentionnez ou vous voulez aller, avec qui, et pourquoi.", marks: 16 },
    ];
    case "spanish": return [
      { number: "1", text: "Read the passage about Marta's school day. Answer the questions in English: (a) What time does Marta start lessons? (b) Give two reasons she prefers science.", marks: 3 },
      { number: "2", text: "Translate the following passage from Spanish into English: 'Los fines de semana ayudo en casa y luego salgo con mis amigos. El sabado pasado fuimos al cine.'", marks: 9 },
      { number: "3", text: "Escribe unas 150 palabras en espanol sobre tu vida sana. Menciona lo que comes, el deporte que haces y lo que quieres cambiar.", marks: 16 },
    ];
    case "combined_science": return [
      { number: "1", text: "Which organelle controls the activities of an animal cell? A) Ribosome B) Nucleus C) Mitochondrion D) Cell membrane", marks: 1 },
      { number: "2", text: "A student heats 5.0 g of copper carbonate until no further change occurs. Explain how the student could show that a chemical change has taken place, and calculate the percentage mass lost if 3.2 g of solid remains.", marks: 4 },
      { number: "3", text: "A car of mass 1200 kg accelerates from 8 m/s to 20 m/s in 6 seconds. Calculate the resultant force acting on the car and explain what happens to its kinetic energy.", marks: 6 },
    ];
    case "business": return [
      { number: "1", text: "Using Item A, calculate the gross profit margin for Brightline Ltd in 2025. Show your working and give your answer to one decimal place.", marks: 3 },
      { number: "2", text: "Explain one benefit and one drawback for Brightline Ltd of selling through an online marketplace rather than its own website.", marks: 4 },
      { number: "3", text: "Brightline Ltd is deciding whether to expand by opening a second store or by investing in digital marketing. Justify which option you would recommend, using Item A.", marks: 9 },
    ];
    case "sociology": return [
      { number: "1", text: "Define the term 'nuclear family'.", marks: 2 },
      { number: "2", text: "Identify and explain one reason why the divorce rate in the UK has increased since 1970.", marks: 4 },
      { number: "3", text: "Discuss how far sociologists would agree that social class is the most important factor affecting educational achievement.", marks: 12 },
    ];
    default: return [];

  }
}
