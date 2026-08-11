/**
 * Bundle configuration wizard.
 *
 * Bundles use the SAME variant system as individual Practice Papers: one
 * `VariantConfigurator` (board style / tier / PaperCarousel) per subject, walked
 * through one subject at a time so large bundles never become a wall of
 * dropdowns. Ends on a review screen that must be valid before checkout.
 */
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleDot,
  Circle,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { VariantConfigurator, type VariantDraft } from "@/components/revizo/VariantConfigurator";
import {
  defaultSelection,
  resolveVariant,
  variantConfigForProduct,
  type SubjectVariantConfig,
} from "@/lib/variants/catalogue";

export interface BundleSubject {
  productKey: string;
  subject: string;
  config: SubjectVariantConfig;
}

export interface BundleVariantPayload {
  productKey: string;
  boardStyle: string;
  tier: "Foundation" | "Higher" | null;
  paperId: string;
}

/** Turns bundle item product keys into configurable subjects (de-duplicated). */
export function bundleSubjects(productKeys: Array<string | null | undefined>): BundleSubject[] {
  const seen = new Set<string>();
  const out: BundleSubject[] = [];
  for (const key of productKeys) {
    if (!key || seen.has(key)) continue;
    const config = variantConfigForProduct(key);
    if (!config) continue;
    seen.add(key);
    out.push({ productKey: key, subject: config.subject, config });
  }
  return out;
}

function initialDrafts(subjects: BundleSubject[]): Record<string, VariantDraft> {
  const drafts: Record<string, VariantDraft> = {};
  for (const s of subjects) {
    const sel = defaultSelection(s.productKey);
    drafts[s.productKey] = {
      boardStyle: sel?.boardStyle ?? null,
      tier: sel?.tier ?? null,
      paperId: sel?.paperId ?? null,
    };
  }
  return drafts;
}

function isValid(productKey: string, draft: VariantDraft | undefined) {
  if (!draft) return false;
  return (
    resolveVariant({
      productKey,
      boardStyle: draft.boardStyle,
      tier: draft.tier,
      paperId: draft.paperId,
    }).availability === "available"
  );
}

interface Props {
  subjects: BundleSubject[];
  /** Called with the validated configuration when the buyer confirms. */
  onConfirm: (variants: BundleVariantPayload[]) => void;
  onCancel: () => void;
  submitting?: boolean;
  confirmLabel?: string;
}

export function BundleConfigurator({
  subjects,
  onConfirm,
  onCancel,
  submitting,
  confirmLabel = "Continue to checkout",
}: Props) {
  const [drafts, setDrafts] = useState<Record<string, VariantDraft>>(() => initialDrafts(subjects));
  // `index === subjects.length` is the review step.
  const [index, setIndex] = useState(0);

  const reviewing = index >= subjects.length;
  const current = subjects[index];

  const allValid = useMemo(
    () => subjects.every((s) => isValid(s.productKey, drafts[s.productKey])),
    [subjects, drafts],
  );

  const payload = (): BundleVariantPayload[] =>
    subjects.map((s) => {
      const d = drafts[s.productKey];
      return {
        productKey: s.productKey,
        boardStyle: d.boardStyle as string,
        tier: d.tier ?? null,
        paperId: d.paperId as string,
      };
    });

  return (
    <div className="space-y-5">
      {/* Compact subject list — jump straight to any subject */}
      <div className="flex flex-wrap gap-1.5">
        {subjects.map((s, i) => {
          const valid = isValid(s.productKey, drafts[s.productKey]);
          const active = i === index;
          return (
            <button
              key={s.productKey}
              type="button"
              onClick={() => setIndex(i)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-colors",
                active
                  ? "border-primary/70 bg-primary/10 text-foreground"
                  : "border-border/60 bg-card/60 text-muted-foreground hover:border-primary/40",
              )}
            >
              {valid ? (
                <Check className="h-3 w-3 text-success" />
              ) : active ? (
                <CircleDot className="h-3 w-3 text-primary" />
              ) : (
                <Circle className="h-3 w-3" />
              )}
              {s.subject}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setIndex(subjects.length)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-colors",
            reviewing
              ? "border-primary/70 bg-primary/10 text-foreground"
              : "border-border/60 bg-card/60 text-muted-foreground hover:border-primary/40",
          )}
        >
          Review
        </button>
      </div>

      {reviewing ? (
        <div className="space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Review your bundle
          </p>
          <ul className="divide-y divide-border/50 rounded-2xl border border-border/60 bg-card/60">
            {subjects.map((s, i) => {
              const d = drafts[s.productKey];
              const valid = isValid(s.productKey, d);
              return (
                <li key={s.productKey} className="flex items-start justify-between gap-3 p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{s.subject}</p>
                    <p className="text-xs text-muted-foreground">
                      {valid
                        ? `${d.boardStyle}-style${d.tier ? ` · ${d.tier}` : ""} · ${
                            s.config.papers.find((p) => p.id === d.paperId)?.label ?? d.paperId
                          }`
                        : "Not configured yet"}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="shrink-0 text-xs"
                    onClick={() => setIndex(i)}
                  >
                    Edit
                  </Button>
                </li>
              );
            })}
          </ul>
          <p className="flex items-start gap-1.5 text-[11px] leading-snug text-muted-foreground">
            <ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0 text-success" />
            Digital purchases are non-refundable once the papers have been accessed or delivered,
            except where required by law.
          </p>
        </div>
      ) : (
        current && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Subject {index + 1} of {subjects.length}
                </p>
                <h3 className="text-lg font-semibold">{current.subject}</h3>
              </div>
            </div>
            <VariantConfigurator
              config={current.config}
              draft={drafts[current.productKey]}
              onChange={(next) => setDrafts((prev) => ({ ...prev, [current.productKey]: next }))}
              compact
            />
          </div>
        )
      )}

      <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => (index === 0 ? onCancel() : setIndex(index - 1))}
          disabled={submitting}
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          {index === 0 ? "Cancel" : "Back"}
        </Button>

        {reviewing ? (
          <Button
            size="sm"
            className="bg-brand-gradient border-0"
            disabled={!allValid || submitting}
            onClick={() => onConfirm(payload())}
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Redirecting…
              </>
            ) : (
              confirmLabel
            )}
          </Button>
        ) : (
          <Button
            size="sm"
            className="bg-brand-gradient border-0"
            disabled={!isValid(current.productKey, drafts[current.productKey])}
            onClick={() => setIndex(index + 1)}
          >
            Save &amp; next <ArrowRight className="ml-1.5 h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
