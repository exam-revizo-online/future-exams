/**
 * Assessment blueprints.
 *
 * A blueprint turns a variant (subject + board style + tier + paper) into an
 * explicit specification for the question writer: topic spread, assessment
 * objectives, question types, command words, mark distribution, scaffolding,
 * diagram needs and difficulty progression.
 *
 * Boards and tiers genuinely differ here — question counts, staging, scaffolding
 * and context all change — so two variants of the same subject cannot come out
 * as the same paper with a different name on the cover.
 *
 * Pure functions only: safe to import anywhere.
 */
import type { BoardStyle, Tier, VariantSelection } from "./catalogue";
import { variantConfigForProduct } from "./catalogue";

export interface Blueprint {
  /** Board name without the "-style" suffix, for the writer prompt. */
  boardName: string;
  subject: string;
  tier: Tier | null;
  paperLabel: string;
  totalMarks: number;
  timeAllowed: string;
  /** Full brief handed to the generator via `notes`. */
  brief: string;
}

/** "Pearson Edexcel-style" -> "Pearson Edexcel". */
export function boardName(board: string): string {
  return board.replace(/-style$/i, "").trim();
}

/** House style of each board, in the terms that actually change a paper. */
const BOARD_TRAITS: Record<BoardStyle, {
  numbering: string;
  structure: string;
  language: string;
  extended: string;
  data: string;
}> = {
  "AQA-style": {
    numbering: "Questions numbered 1, 2, 3 with parts 1.1, 1.2, 1.3 (AQA decimal sub-numbering).",
    structure:
      "Many short questions building from 1-mark recall to 4-6 mark applications. Frequent multiple-choice 'Tick one box' items early on.",
    language: "Terse, plain command sentences. One instruction per part. Marks shown as [2 marks].",
    extended: "One or two 6-mark levelled responses assessed with a Level 1-3 grid.",
    data: "Compact tables and simple line/bar graphs; students often complete or read from a provided grid.",
  },
  "Pearson Edexcel-style": {
    numbering: "Questions numbered 1, 2, 3 with parts (a), (b), (c) and (i)/(ii) where a part splits.",
    structure:
      "Fewer, longer questions with a clear stem paragraph and staged parts that build on each other. Working space signalled explicitly.",
    language:
      "Contextual, real-world stems ('A shop sells...', 'A student investigates...'). Each question and sub-part ends with its allocation as [X marks].",
    extended: "Longer structured responses worth 6-9 marks with explicit assessment bullet points.",
    data: "Richer stimulus: multi-row tables, scaled diagrams, and figures referred to as 'Figure 1'.",
  },
  "OCR-style": {
    numbering: "Questions numbered 1, 2, 3 with parts (a), (b), (c); sub-parts as (i), (ii).",
    structure:
      "Balanced spread with distinctive multi-step problem solving and synoptic links across topics inside one question.",
    language:
      "Precise technical wording, heavier use of 'Justify', 'Deduce', 'Compare' and 'Explain why'. Each question and sub-part ends with [X marks]. Marks shown as [3 marks].",
    extended: "One 6-mark levelled response plus a 4-mark evaluative part.",
    data: "Line graphs to plot, unfamiliar contexts, and 'use the information provided' style stimulus.",
  },
  "WJEC/Eduqas-style": {
    numbering: "Questions numbered 1, 2, 3 with parts (a), (b), (c) and roman sub-parts.",
    structure:
      "Steady incline in demand, generous scaffolding early, and a clearly signposted quality-of-writing question.",
    language: "Accessible, supportive phrasing with explicit signposts ('You should refer to...'). Marks shown as [2].",
    extended: "One extended response assessed for content and quality of extended response (QER). Each question and sub-part ends with [X marks]. Marks shown as [2 marks].",
    data: "Photographs, maps or simple annotated diagrams to interpret.",
  },
};

/** Subject family drives question types, AOs and diagram needs. */
type Family =
  | "maths" | "science" | "english-language" | "english-literature"
  | "humanities" | "language" | "computing" | "business" | "social";

function familyFor(subject: string): Family {
  const s = subject.toLowerCase();
  if (s.includes("math")) return "maths";
  if (/biology|chemistry|physics|combined science/.test(s)) return "science";
  if (s.includes("english language")) return "english-language";
  if (s.includes("english literature")) return "english-literature";
  if (/geography|history|religious/.test(s)) return "humanities";
  if (/french|spanish|german/.test(s)) return "language";
  if (/computer/.test(s)) return "computing";
  if (/business/.test(s)) return "business";
  if (/sociology|psychology/.test(s)) return "social";
  return "humanities";
}

const FAMILY_RULES: Record<Family, {
  objectives: string;
  types: string;
  commands: string;
  diagrams: string;
  progression: string;
}> = {
  maths: {
    objectives: "AO1 accurate methods (~50%), AO2 reasoning and proof (~25%), AO3 problem solving in context (~25%).",
    types: "Fluency calculations, multi-step problems, algebraic manipulation, geometric reasoning, ratio/proportion in context, statistics interpretation, one proof-style reasoning question.",
    commands: "Work out, Calculate, Solve, Show that, Prove, Explain why your answer is reasonable, Give your answer to 3 significant figures.",
    diagrams: "Include at least three original diagrams described precisely in words (not copied): a labelled geometric figure, a graph grid, and a table of values.",
    progression: "Marks per question rise from 1-2 early to 4-5 late; the final two questions are unstructured problem solving.",
  },
  science: {
    objectives: "AO1 knowledge (~40%), AO2 application (~40%), AO3 analysis and evaluation of experiments and data (~20%).",
    types: "Recall items, 'Tick one box', calculations with units and significant figures, required-practical method and improvement questions, graph plotting/reading, one levelled 6-mark explanation.",
    commands: "State, Describe, Explain, Calculate, Suggest, Evaluate, Determine, Give one reason.",
    diagrams: "Include original apparatus diagrams and one data table with results to process. Describe each diagram fully in words.",
    progression: "Start with recall and single-step calculations, finish with multi-step data analysis and the levelled response.",
  },
  "english-language": {
    objectives: "AO1 identify and interpret, AO2 language and structure analysis, AO3/AO4 comparison and evaluation, AO5/AO6 writing content, organisation and technical accuracy.",
    types: "Short retrieval, language analysis, structure analysis, evaluation of a statement, and one extended writing task with an explicit audience, purpose and form.",
    commands: "List four things, How does the writer use language, How is the text structured, To what extent do you agree, Write a...",
    diagrams: "No diagrams. Provide an ORIGINAL Revizo-written extract of 350-500 words for the reading section — never a real published extract.",
    progression: "Reading section builds from 4 to 20 marks, followed by a 40-mark writing task.",
  },
  "english-literature": {
    objectives: "AO1 informed personal response with evidence, AO2 language/form/structure, AO3 context, AO4 vocabulary and accuracy.",
    types: "Extract-based essay question, whole-text essay question, comparative poetry question and unseen poetry response.",
    commands: "Starting with this extract, explore how..., How does the writer present..., Compare the ways poets present...",
    diagrams: "No diagrams. Use only ORIGINAL Revizo-written poems or passages, clearly labelled as Revizo practice material.",
    progression: "Each question is a single extended essay worth 30-34 marks with a clear focus statement.",
  },
  humanities: {
    objectives: "AO1 knowledge, AO2 understanding and application, AO3 source/interpretation analysis, AO4 evaluation and judgement.",
    types: "Short knowledge items, source usefulness/interpretation analysis, 'explain the significance' questions, and one extended evaluative essay.",
    commands: "Identify, Describe, Explain, Assess the extent, How useful is Source A, To what extent do you agree.",
    diagrams: "Include one ORIGINAL source: a Revizo-written written source or a described map/graph. Never reproduce a real exam source.",
    progression: "Marks climb from 2-4 to a 12-16 mark evaluative question with an explicit judgement requirement.",
  },
  language: {
    objectives: "Reading comprehension, translation into English, translation into the target language, and structured written production.",
    types: "Multiple-choice comprehension, short answers in English, gap-fill, translation both ways, and two writing tasks at different lengths.",
    commands: "Answer the questions in English, Translate into English, Translate into the target language, Write approximately 90 words.",
    diagrams: "No diagrams. Provide ORIGINAL short target-language texts written by Revizo.",
    progression: "Comprehension first, then translation, then the extended writing tasks.",
  },
  computing: {
    objectives: "AO1 knowledge of principles, AO2 application to real contexts, AO3 analysis, design and evaluation of computational solutions.",
    types: "Definition and comparison items, binary/hex/denary conversions, trace tables, pseudocode writing and correction, network/security scenarios, one extended evaluation.",
    commands: "State, Describe, Explain, Complete the trace table, Write an algorithm using pseudocode, Compare, Discuss.",
    diagrams: "Include original described diagrams: a network topology, a trace table and a pseudocode listing in a monospaced block.",
    progression: "Short recall first, then applied problems, then an 8-mark discussion.",
  },
  business: {
    objectives: "AO1 knowledge, AO2 application to a business context, AO3 analysis of the effects, AO4 evaluation and recommendation.",
    types: "Multiple-choice, short calculations (revenue, profit, break-even, ratios), applied analysis from a case study and one recommendation question.",
    commands: "State, Calculate, Analyse, Justify, Recommend, Explain one benefit.",
    diagrams: "Provide one ORIGINAL Revizo case study of a fictional business plus a financial data table.",
    progression: "Objective items, then calculations, then 6-9 mark analysis and a 12-mark justified recommendation.",
  },
  social: {
    objectives: "AO1 knowledge and understanding, AO2 application including research methods, AO3 analysis and evaluation of evidence.",
    types: "Short definitions, source/item interpretation, methods questions on strengths and limitations, and one extended evaluative essay.",
    commands: "Define, Identify, Describe, Explain, Discuss how far sociologists would agree.",
    diagrams: "Include one ORIGINAL data item: a Revizo-written study summary or statistics table.",
    progression: "Definitions and short items first, then a methods question, then a 12-mark evaluation.",
  },
};

const TIER_RULES: Record<Tier, string> = {
  Foundation:
    "FOUNDATION TIER: grades 1-5 demand. Heavy scaffolding — split multi-step work into signposted parts, give formulae and units where needed, keep numbers friendly, and avoid abstract algebraic or synoptic leaps. Use more 1-2 mark items and at most one 6-mark levelled response. Vocabulary must be accessible; define technical terms in the stem where they are not the thing being tested.",
  Higher:
    "HIGHER TIER: grades 4-9 demand. Minimal scaffolding — expect unstructured multi-step reasoning, abstract manipulation, unfamiliar contexts and synoptic links across topics. Include at least two questions where the method is not signposted, and finish with the hardest items.",
};

const ORIGINALITY = `ORIGINALITY (NON-NEGOTIABLE):
- Every question, extract, source, dataset and diagram must be ORIGINAL Revizo material.
- Do NOT copy, reproduce, closely paraphrase or lightly reword any real exam board question, mark scheme, extract, source, image or dataset.
- Do NOT name or imply any real past paper, series, or official specification code.
- Write papers in the STYLE of the board only. Refer to Revizo, never to the board, inside the paper body.
- Diagrams must be described in words as original figures; never reference an existing figure.`;

/** Builds the full blueprint for one variant. */
export function buildBlueprint(selection: VariantSelection): Blueprint {
  const config = variantConfigForProduct(selection.productKey);
  const traits = BOARD_TRAITS[selection.boardStyle];
  const family = familyFor(selection.subject);
  const rules = FAMILY_RULES[family];
  const paper = config?.papers.find((p) => p.id === selection.paperId);

  const totalMarks = config?.totalMarks ?? 80;
  const timeAllowed = config?.timeAllowed ?? "1 hour 30 minutes";

  const brief = [
    `PAPER: GCSE ${selection.subject} — ${selection.paperLabel}${selection.tier ? ` (${selection.tier} tier)` : ""}, written in ${boardName(selection.boardStyle)} house style.`,
    paper?.summary ? `COVERAGE: ${paper.summary}` : null,
    `TOTAL MARKS: ${totalMarks}. TIME: ${timeAllowed}.`,
    "",
    `HOUSE STYLE — ${boardName(selection.boardStyle)}:`,
    `- Numbering: ${traits.numbering}`,
    `- Structure: ${traits.structure}`,
    `- Language: ${traits.language}`,
    `- Extended response: ${traits.extended}`,
    `- Stimulus and data: ${traits.data}`,
    "",
    "ASSESSMENT BLUEPRINT:",
    `- Objectives: ${rules.objectives}`,
    `- Question types: ${rules.types}`,
    `- Command words to use: ${rules.commands}`,
    `- Diagrams and stimulus: ${rules.diagrams}`,
    `- Difficulty progression: ${rules.progression}`,
    "",
    selection.tier ? TIER_RULES[selection.tier] : "SINGLE TIER: full ability range in one paper, so include both accessible openers and demanding closing questions.",
    "",
    ORIGINALITY,
  ]
    .filter((line) => line !== null)
    .join("\n");

  return {
    boardName: boardName(selection.boardStyle),
    subject: selection.subject,
    tier: selection.tier,
    paperLabel: selection.paperLabel,
    totalMarks,
    timeAllowed,
    brief,
  };
}
