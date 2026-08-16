/** One-off pilot generation script. Deleted after use. */
import { resolveVariant } from "@/lib/variants/catalogue";
import { specFromSelection } from "@/lib/variants/variants.server";
import * as ai from "@/lib/ai-paper.server";
import { renderAndStorePair, resourceAvailability, resourcePaths, pairFileNames } from "@/lib/paper-generation.server";

const res = resolveVariant({
  productKey: "predicted_gcse_maths_aqa",
  boardStyle: "AQA-style",
  tier: "Higher",
  paperId: "paper-2",
});
if (!res.selection) throw new Error(`variant unresolved: ${res.availability} ${res.reason}`);
console.log("availability:", res.availability, JSON.stringify(res.selection));

const spec = specFromSelection(res.selection);
console.log("libraryKey:", spec.libraryKey, "marks:", spec.totalMarks, "time:", spec.timeAllowed);

let draft = await ai.generateQuestionsStage(spec);
console.log("questions chars:", draft.questions?.length);
draft = { ...draft, ...(await ai.generateMarkSchemeStage({ ...spec, questions: draft.questions ?? "" })) };
console.log("markScheme chars:", (draft as any).markScheme?.length);
draft = { ...draft, ...(await ai.generateStudyStage({ ...spec, questions: draft.questions ?? "" })) };

const path = await renderAndStorePair(spec, ai.draftToSections(draft));
console.log("stored pdf_path:", path);
console.log("paths:", JSON.stringify(resourcePaths(spec.libraryKey)));
console.log("names:", JSON.stringify(pairFileNames(spec.paperLabel)));
console.log("availability:", JSON.stringify(await resourceAvailability(spec.libraryKey)));
await Bun.write("/tmp/pilot-draft.json", JSON.stringify(draft, null, 2));
