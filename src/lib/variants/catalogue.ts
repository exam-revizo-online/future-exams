/**
 * Practice Paper variant catalogue.
 *
 * One Stripe product per subject. The exam-board style, tier and paper the
 * student wants are a *variant* of that product, chosen at purchase time and
 * recorded against the entitlement — never a separate product.
 *
 * This module is pure config + pure functions, so it is safe to import from
 * both browser components and server code.
 */
import {
  isBoardRestricted,
  isPaperRestricted,
  tierSelectionSuspended,
} from "./restrictions";



/** Board styles we write papers in. Always "-style": Revizo is independent. */
export const BOARD_STYLES = [
  "AQA-style",
  "Pearson Edexcel-style",
  "OCR-style",
  "WJEC/Eduqas-style",
] as const;

export type BoardStyle = (typeof BOARD_STYLES)[number];

export type Tier = "Foundation" | "Higher";

export const INDEPENDENCE_NOTE =
  "Revizo papers are original practice materials written in the style of each exam board. " +
  "Revizo is independent and not affiliated with, endorsed by, or connected to AQA, Pearson Edexcel, OCR, WJEC or Eduqas.";

export interface VariantPaperOption {
  /** Stable id used in variant ids and library keys, e.g. "paper-1". */
  id: string;
  /** Student-facing label, e.g. "Paper 1". */
  label: string;
  /** Short description of what the paper covers. */
  summary: string;
  /** Board styles this paper exists for. Omit for "all boards in the subject". */
  boards?: BoardStyle[];
  /** Tiers this paper exists for. Omit for "all tiers in the subject". */
  tiers?: Tier[];
  comingSoon?: boolean;
}

export interface SubjectVariantConfig {
  /** Subject name, matching `gcseStorefront.subject`. */
  subject: string;
  productKey: string;
  /** Board styles available now. */
  boards: BoardStyle[];
  /** Board styles announced but not written yet. */
  comingSoonBoards?: BoardStyle[];
  /**
   * Tiers for this subject. Empty array = the subject is not tiered, so the
   * tier selector must be hidden entirely (not shown greyed out).
   */
  tiers: Tier[];
  papers: VariantPaperOption[];
  /** Minutes allowed, used by the generator. */
  timeAllowed: string;
  totalMarks: number;
}

const TIERED: Tier[] = ["Foundation", "Higher"];
const UNTIERED: Tier[] = [];

const ALL_BOARDS: BoardStyle[] = [
  "AQA-style",
  "Pearson Edexcel-style",
  "OCR-style",
  "WJEC/Eduqas-style",
];

function paper(
  id: string,
  label: string,
  summary: string,
  extra: Partial<VariantPaperOption> = {},
): VariantPaperOption {
  return { id, label, summary, ...extra };
}

/**
 * Per-subject variant availability.
 *
 * Tiering follows the real qualifications: Maths, the sciences and the modern
 * languages are tiered; English, humanities, business, sociology, RS and
 * Computer Science are single-tier.
 */
export const SUBJECT_VARIANTS: SubjectVariantConfig[] = [
  {
    subject: "Mathematics",
    productKey: "predicted_gcse_maths_aqa",
    boards: ["AQA-style", "Pearson Edexcel-style", "OCR-style"],
    comingSoonBoards: ["WJEC/Eduqas-style"],
    tiers: TIERED,
    timeAllowed: "1 hour 30 minutes",
    totalMarks: 80,
    papers: [
      paper("paper-1", "Paper 1 (Non-Calculator)", "Number, algebra, ratio, geometry and probability, no calculator."),
      paper("paper-2", "Paper 2 (Calculator)", "Calculator-allowed problem solving across the full content."),
      paper("paper-3", "Paper 3 (Calculator)", "Second calculator paper with heavier statistics and reasoning."),
    ],
  },
  {
    subject: "Biology",
    productKey: "predicted_gcse_biology_aqa",
    boards: ["AQA-style", "Pearson Edexcel-style", "OCR-style"],
    comingSoonBoards: ["WJEC/Eduqas-style"],
    tiers: TIERED,
    timeAllowed: "1 hour 45 minutes",
    totalMarks: 100,
    papers: [
      paper("paper-1", "Paper 1", "Cell biology, organisation, infection and response, bioenergetics."),
      paper("paper-2", "Paper 2", "Homeostasis, inheritance, variation, evolution and ecology."),
    ],
  },
  {
    subject: "Chemistry",
    productKey: "predicted_gcse_chem_ocr",
    boards: ["AQA-style", "Pearson Edexcel-style", "OCR-style"],
    comingSoonBoards: ["WJEC/Eduqas-style"],
    tiers: TIERED,
    timeAllowed: "1 hour 45 minutes",
    totalMarks: 100,
    papers: [
      paper("paper-1", "Paper 1", "Atomic structure, bonding, quantitative chemistry, chemical changes."),
      paper("paper-2", "Paper 2", "Rates, organic chemistry, analysis, atmosphere and resources."),
    ],
  },
  {
    subject: "Physics",
    productKey: "predicted_gcse_physics_aqa",
    boards: ["AQA-style", "Pearson Edexcel-style", "OCR-style"],
    comingSoonBoards: ["WJEC/Eduqas-style"],
    tiers: TIERED,
    timeAllowed: "1 hour 45 minutes",
    totalMarks: 100,
    papers: [
      paper("paper-1", "Paper 1", "Energy, electricity, particle model and atomic structure."),
      paper("paper-2", "Paper 2", "Forces, waves, magnetism and electromagnetism."),
    ],
  },
  {
    subject: "Combined Science (Trilogy)",
    productKey: "predicted_gcse_comb_sci_aqa",
    boards: ["AQA-style", "Pearson Edexcel-style", "OCR-style"],
    comingSoonBoards: ["WJEC/Eduqas-style"],
    tiers: TIERED,
    timeAllowed: "1 hour 15 minutes",
    totalMarks: 70,
    papers: [
      paper("biology-1", "Biology Paper 1", "Cells, organisation, infection and bioenergetics."),
      paper("chemistry-1", "Chemistry Paper 1", "Atomic structure, bonding and chemical changes."),
      paper("physics-1", "Physics Paper 1", "Energy, electricity and particle model."),
    ],
  },
  {
    subject: "English Language",
    productKey: "predicted_gcse_english_lang_aqa",
    boards: ["AQA-style", "Pearson Edexcel-style", "OCR-style", "WJEC/Eduqas-style"],
    tiers: UNTIERED,
    timeAllowed: "1 hour 45 minutes",
    totalMarks: 80,
    papers: [
      paper("paper-1", "Paper 1", "Fiction reading and descriptive/narrative writing."),
      paper("paper-2", "Paper 2", "Non-fiction reading and writing to present a viewpoint."),
    ],
  },
  {
    subject: "English Literature",
    productKey: "predicted_gcse_english_lit_aqa",
    boards: ["AQA-style", "Pearson Edexcel-style", "OCR-style", "WJEC/Eduqas-style"],
    tiers: UNTIERED,
    timeAllowed: "1 hour 45 minutes",
    totalMarks: 64,
    papers: [
      paper("paper-1", "Paper 1", "Shakespeare and the 19th-century novel."),
      paper("paper-2", "Paper 2", "Modern texts, poetry anthology and unseen poetry."),
    ],
  },
  {
    subject: "Geography",
    productKey: "predicted_gcse_geography_aqa",
    boards: ["AQA-style", "Pearson Edexcel-style", "OCR-style"],
    comingSoonBoards: ["WJEC/Eduqas-style"],
    tiers: UNTIERED,
    timeAllowed: "1 hour 30 minutes",
    totalMarks: 88,
    papers: [
      paper("paper-1", "Paper 1", "Physical geography: hazards, landscapes and living world."),
      paper("paper-2", "Paper 2", "Human geography: urban, economic world and resource management."),
      paper("paper-3", "Paper 3", "Geographical applications, issue evaluation and fieldwork.", { comingSoon: true }),
    ],
  },
  {
    subject: "History",
    productKey: "predicted_gcse_history_aqa",
    boards: ["AQA-style", "Pearson Edexcel-style", "OCR-style"],
    comingSoonBoards: ["WJEC/Eduqas-style"],
    tiers: UNTIERED,
    timeAllowed: "2 hours",
    totalMarks: 84,
    papers: [
      paper("paper-1", "Paper 1", "Period study and wider world depth study with sources."),
      paper("paper-2", "Paper 2", "Thematic study and British depth study with the historic environment."),
    ],
  },
  {
    subject: "Computer Science",
    productKey: "predicted_gcse_cs_ocr",
    boards: ["OCR-style", "AQA-style", "Pearson Edexcel-style"],
    comingSoonBoards: ["WJEC/Eduqas-style"],
    tiers: UNTIERED,
    timeAllowed: "1 hour 30 minutes",
    totalMarks: 80,
    papers: [
      paper("paper-1", "Paper 1", "Computer systems: architecture, networks, security and ethics."),
      paper("paper-2", "Paper 2", "Computational thinking, algorithms and programming."),
    ],
  },
  {
    subject: "Religious Studies",
    productKey: "predicted_gcse_rs_aqa",
    boards: ["AQA-style", "Pearson Edexcel-style", "OCR-style"],
    comingSoonBoards: ["WJEC/Eduqas-style"],
    tiers: UNTIERED,
    timeAllowed: "1 hour 45 minutes",
    totalMarks: 96,
    papers: [
      paper("paper-1", "Paper 1", "Beliefs, teachings and practices of two religions."),
      paper("paper-2", "Paper 2", "Thematic studies: relationships, life, peace and justice."),
    ],
  },
  {
    subject: "French",
    productKey: "predicted_gcse_french_aqa",
    boards: ["AQA-style", "Pearson Edexcel-style"],
    comingSoonBoards: ["OCR-style", "WJEC/Eduqas-style"],
    tiers: TIERED,
    timeAllowed: "1 hour",
    totalMarks: 60,
    papers: [
      paper("reading", "Reading", "Authentic-style texts with comprehension and translation into English."),
      paper("writing", "Writing", "Structured writing tasks and translation into French."),
    ],
  },
  {
    subject: "Spanish",
    productKey: "predicted_gcse_spanish_aqa",
    boards: ["AQA-style", "Pearson Edexcel-style"],
    comingSoonBoards: ["OCR-style", "WJEC/Eduqas-style"],
    tiers: TIERED,
    timeAllowed: "1 hour",
    totalMarks: 60,
    papers: [
      paper("reading", "Reading", "Authentic-style texts with comprehension and translation into English."),
      paper("writing", "Writing", "Structured writing tasks and translation into Spanish."),
    ],
  },
  {
    subject: "Business Studies",
    productKey: "predicted_gcse_business_aqa",
    boards: ["AQA-style", "Pearson Edexcel-style", "OCR-style"],
    comingSoonBoards: ["WJEC/Eduqas-style"],
    tiers: UNTIERED,
    timeAllowed: "1 hour 45 minutes",
    totalMarks: 90,
    papers: [
      paper("paper-1", "Paper 1", "Influences of operations and human resources on business activity."),
      paper("paper-2", "Paper 2", "Influences of marketing and finance on business activity."),
    ],
  },
  {
    subject: "Sociology",
    productKey: "predicted_gcse_sociology_aqa",
    boards: ["AQA-style", "OCR-style"],
    comingSoonBoards: ["Pearson Edexcel-style", "WJEC/Eduqas-style"],
    tiers: UNTIERED,
    timeAllowed: "1 hour 45 minutes",
    totalMarks: 100,
    papers: [
      paper("paper-1", "Paper 1", "The sociology of families and education with research methods."),
      paper("paper-2", "Paper 2", "Crime and deviance, social stratification and research methods."),
    ],
  },
];

const BY_PRODUCT_KEY = new Map(SUBJECT_VARIANTS.map((s) => [s.productKey, s]));
const BY_SUBJECT = new Map(SUBJECT_VARIANTS.map((s) => [s.subject.toLowerCase(), s]));

export function variantConfigForProduct(productKey: string): SubjectVariantConfig | null {
  return BY_PRODUCT_KEY.get(productKey) ?? null;
}

export function variantConfigForSubject(subject: string): SubjectVariantConfig | null {
  return BY_SUBJECT.get(subject.trim().toLowerCase()) ?? null;
}

/** Subjects with no variant config yet still work as single-version products. */
export function isVariantSubject(productKey: string): boolean {
  return BY_PRODUCT_KEY.has(productKey);
}

/** A concrete, student-chosen version of a subject product. */
export interface VariantSelection {
  productKey: string;
  subject: string;
  boardStyle: BoardStyle;
  /** null when the subject is not tiered. */
  tier: Tier | null;
  paperId: string;
  paperLabel: string;
}

export type VariantAvailability =
  | "available"
  | "coming_soon"
  | "temporarily_unavailable"
  | "invalid";

export interface VariantResolution {
  availability: VariantAvailability;
  reason: string | null;
  selection: VariantSelection | null;
}


function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Canonical id for a variant. Stored on entitlements and used for downloads. */
export function variantId(input: {
  productKey: string;
  boardStyle: string;
  tier: string | null;
  paperId: string;
}): string {
  return [
    input.productKey,
    slug(input.boardStyle),
    input.tier ? slug(input.tier) : "single",
    slug(input.paperId),
  ].join("__");
}

/** Deterministic cache key for the generated PDF of a variant. */
export function variantLibraryKey(selection: VariantSelection): string {
  return variantId(selection).slice(0, 120);
}

/** Student-facing one-line description of a variant. */
export function variantLabel(selection: VariantSelection): string {
  const parts = [`GCSE ${selection.subject}`, selection.paperLabel, selection.boardStyle];
  if (selection.tier) parts.splice(2, 0, selection.tier);
  return parts.join(" · ");
}

/**
 * Validates a requested combination against the catalogue.
 * Called on the client for UI state AND on the server before checkout, so a
 * tampered request can never buy an unavailable version.
 */
export function resolveVariant(input: {
  productKey: string;
  boardStyle?: string | null;
  tier?: string | null;
  paperId?: string | null;
}): VariantResolution {
  const config = variantConfigForProduct(input.productKey);
  if (!config) {
    return { availability: "invalid", reason: "Unknown practice paper.", selection: null };
  }

  const board = (input.boardStyle ?? "").trim();
  if (!board) {
    return { availability: "invalid", reason: "Choose an exam board style.", selection: null };
  }
  const knownBoard = BOARD_STYLES.find((b) => b === board);
  if (!knownBoard) {
    return { availability: "invalid", reason: "That exam board style isn't supported.", selection: null };
  }
  // TEMPORARY restriction — enforced here so UI, checkout and downloads agree.
  if (isBoardRestricted(knownBoard)) {
    return {
      availability: "temporarily_unavailable",
      reason: `${knownBoard} papers are temporarily unavailable while we fix them.`,
      selection: null,
    };
  }
  if (!config.boards.includes(knownBoard)) {
    if (config.comingSoonBoards?.includes(knownBoard)) {
      return {
        availability: "coming_soon",
        reason: `${knownBoard} ${config.subject} papers are coming soon.`,
        selection: null,
      };
    }
    return { availability: "invalid", reason: "That exam board style isn't available for this subject.", selection: null };
  }

  // ---- tier ----
  const tiered = config.tiers.length > 0 && !tierSelectionSuspended();

  let tier: Tier | null = null;
  if (tiered) {
    const requested = (input.tier ?? "").trim();
    if (!requested) {
      return { availability: "invalid", reason: "Choose Foundation or Higher.", selection: null };
    }
    const match = config.tiers.find((t) => t.toLowerCase() === requested.toLowerCase());
    if (!match) {
      return { availability: "invalid", reason: "That tier isn't available for this subject.", selection: null };
    }
    tier = match;
  } else if (input.tier && !tierSelectionSuspended()) {
    // Untiered subject: a tier must never be recorded against it.
    return { availability: "invalid", reason: "This subject isn't tiered.", selection: null };
  }

  // ---- paper ----
  const requestedPaper = (input.paperId ?? "").trim();
  if (!requestedPaper) {
    return { availability: "invalid", reason: "Choose which paper you want.", selection: null };
  }
  const paperOption = config.papers.find((p) => p.id === requestedPaper);
  if (!paperOption) {
    return { availability: "invalid", reason: "That paper isn't available for this subject.", selection: null };
  }
  // TEMPORARY restriction — only the Paper 1 equivalent is available for now.
  if (isPaperRestricted(paperOption.id)) {
    return {
      availability: "temporarily_unavailable",
      reason: `${paperOption.label} is temporarily unavailable while we fix it.`,
      selection: null,
    };
  }
  if (paperOption.boards && !paperOption.boards.includes(knownBoard)) {
    return { availability: "invalid", reason: `${paperOption.label} isn't part of the ${knownBoard} course.`, selection: null };
  }
  if (tier && paperOption.tiers && !paperOption.tiers.includes(tier)) {
    return { availability: "invalid", reason: `${paperOption.label} isn't available at ${tier}.`, selection: null };
  }
  if (paperOption.comingSoon) {
    return { availability: "coming_soon", reason: `${paperOption.label} is coming soon.`, selection: null };
  }


  return {
    availability: "available",
    reason: null,
    selection: {
      productKey: config.productKey,
      subject: config.subject,
      boardStyle: knownBoard,
      tier,
      paperId: paperOption.id,
      paperLabel: paperOption.label,
    },
  };
}

/** First available combination for a subject, used to seed the selector UI. */
export function defaultSelection(productKey: string): VariantSelection | null {
  const config = variantConfigForProduct(productKey);
  if (!config) return null;
  for (const board of config.boards) {
    const tiers: (Tier | null)[] = config.tiers.length ? config.tiers : [null];
    for (const tier of tiers) {
      for (const p of config.papers) {
        const res = resolveVariant({
          productKey,
          boardStyle: board,
          tier,
          paperId: p.id,
        });
        if (res.availability === "available" && res.selection) return res.selection;
      }
    }
  }
  return null;
}

/** Every board style shown in the selector, available ones first. */
export function selectableBoards(config: SubjectVariantConfig): Array<{
  board: BoardStyle;
  available: boolean;
  /** Temporarily switched off by the central restriction flags. */
  restricted: boolean;
}> {
  return ALL_BOARDS.filter(
    (b) => config.boards.includes(b) || config.comingSoonBoards?.includes(b),
  ).map((b) => ({
    board: b,
    available: config.boards.includes(b) && !isBoardRestricted(b),
    restricted: isBoardRestricted(b),
  }));
}


/** What the buyer gets, printed on the product page and in the email. */
export function variantIncludes(selection: VariantSelection): string[] {
  return [
    `${selection.paperLabel} question paper (${selection.boardStyle}${selection.tier ? `, ${selection.tier}` : ""})`,
    "Matching Revizo mark scheme",
    "Examiner-style guidance and topic breakdown",
    "Instant PDF download, yours to keep",
  ];
}
