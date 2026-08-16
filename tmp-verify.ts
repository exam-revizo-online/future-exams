/** One-off pilot verification script. Deleted after use. */
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { resourcePaths, resourceAvailability, pairFileNames, createSignedUrl } from "@/lib/paper-generation.server";

const key = "predicted_gcse_maths_aqa__aqa-style__higher__paper-2";
const paths = resourcePaths(key);
const names = pairFileNames("GCSE Mathematics · Paper 2 (Calculator) · Higher · AQA-style");
console.log("availability:", JSON.stringify(await resourceAvailability(key)));

for (const [k, p] of Object.entries({ question: paths.question, markscheme: paths.markscheme, zip: paths.zip })) {
  const { data, error } = await supabaseAdmin.storage.from("predicted-papers").download(p);
  if (error || !data) throw new Error(`${k} download failed: ${error?.message}`);
  const bytes = new Uint8Array(await data.arrayBuffer());
  await Bun.write(`/tmp/pilot-${k}${k === "zip" ? ".zip" : ".pdf"}`, bytes);
  console.log(k, "bytes:", bytes.length, "magic:", new TextDecoder().decode(bytes.slice(0, 5)));
}

for (const [k, p, n] of [
  ["question", paths.question, names.question],
  ["markscheme", paths.markscheme, names.markscheme],
  ["both", paths.zip, names.zip],
] as const) {
  const url = await createSignedUrl(p, n);
  const head = await fetch(url);
  console.log("signed", k, head.status, head.headers.get("content-type"), head.headers.get("content-length"));
}
