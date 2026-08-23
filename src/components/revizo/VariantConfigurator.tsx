import { Check, Info, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { PaperCarousel } from "@/components/revizo/PaperCarousel";

import {
  INDEPENDENCE_NOTE,
  selectableBoards,
  resolveVariant,
  variantIncludes,
  type BoardStyle,
  type SubjectVariantConfig,
  type Tier,
  type VariantSelection,
} from "@/lib/variants/catalogue";
import {
  RESTRICTION_NOTICE,
  TEMPORARILY_UNAVAILABLE_LABEL,
  restrictionsActive,
  tierSelectionSuspended,
} from "@/lib/variants/restrictions";


export interface VariantDraft {
  boardStyle: BoardStyle | null;
  tier: Tier | null;
  paperId: string | null;
}

interface Props {
  config: SubjectVariantConfig;
  draft: VariantDraft;
  onChange: (next: VariantDraft) => void;
  /** Hide the "what's included" summary when the parent renders its own. */
  compact?: boolean;
}

/** One selectable option tile. */
function OptionCard({
  label,
  hint,
  selected,
  disabled,
  onSelect,
}: {
  label: string;
  hint?: string;
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onSelect}
      disabled={disabled}
      aria-pressed={selected}
      className={cn(
        "relative w-full text-left rounded-2xl border p-3.5 transition-all",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
        selected
          ? "border-primary/70 bg-primary/10 shadow-[0_0_0_1px_hsl(var(--primary)/0.35)]"
          : "border-border/60 bg-card/60 hover:border-primary/40 hover:bg-card",
        disabled && "opacity-45 cursor-not-allowed hover:border-border/60 hover:bg-card/60",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-medium text-sm leading-snug">{label}</span>
        {selected && !disabled && <Check className="h-4 w-4 text-primary shrink-0" />}
        {disabled && <Lock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />}
      </div>
      {hint && <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{hint}</p>}
    </button>
  );
}

function GroupLabel({ children, note }: { children: React.ReactNode; note?: string }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {children}
      </span>
      {note && <span className="text-[11px] text-muted-foreground/70">{note}</span>}
    </div>
  );
}

/**
 * Board style / tier / paper picker for one subject.
 *
 * The tier group is hidden entirely for untiered subjects, and unavailable
 * combinations render locked with "Coming soon" instead of silently failing at
 * checkout.
 */
export function VariantConfigurator({ config, draft, onChange, compact }: Props) {
  const boards = selectableBoards(config);
  const tierSuspended = tierSelectionSuspended();
  const tiered = config.tiers.length > 0;
  const tierSelectable = tiered && !tierSuspended;

  const resolution = resolveVariant({
    productKey: config.productKey,
    boardStyle: draft.boardStyle,
    tier: draft.tier,
    paperId: draft.paperId,
  });
  const selection: VariantSelection | null = resolution.selection;

  const paperAvailability = (paperId: string) => {
    if (!draft.boardStyle) return "available" as const;
    const res = resolveVariant({
      productKey: config.productKey,
      boardStyle: draft.boardStyle,
      tier: tierSelectable ? draft.tier : null,
      paperId,
    });
    return res.availability;
  };

  return (
    <div className="space-y-6">
      {restrictionsActive() && (
        <p className="flex items-start gap-2 rounded-2xl border border-border/60 bg-muted/40 p-3 text-[11px] leading-snug text-muted-foreground">
          <Info className="mt-px h-3.5 w-3.5 shrink-0" />
          {RESTRICTION_NOTICE}
        </p>
      )}

      {/* Board style */}
      <div className="space-y-2.5">
        <GroupLabel note="Written in the style of your board">Exam board style</GroupLabel>
        <div className="grid grid-cols-2 gap-2.5">
          {boards.map(({ board, available, restricted }) => (
            <OptionCard
              key={board}
              label={board}
              hint={
                available ? undefined : restricted ? TEMPORARILY_UNAVAILABLE_LABEL : "Coming soon"
              }
              selected={draft.boardStyle === board}
              disabled={!available}
              onSelect={() => onChange({ ...draft, boardStyle: board })}
            />
          ))}
        </div>
      </div>

      {/* Tier — only for genuinely tiered subjects */}
      {tiered && (
        <div className="space-y-2.5">
          <GroupLabel note={tierSuspended ? TEMPORARILY_UNAVAILABLE_LABEL : "Match the tier you're entered for"}>
            Tier
          </GroupLabel>
          <div className="grid grid-cols-2 gap-2.5">
            {config.tiers.map((tier) => (
              <OptionCard
                key={tier}
                label={tier}
                hint={
                  tierSuspended
                    ? TEMPORARILY_UNAVAILABLE_LABEL
                    : tier === "Foundation"
                      ? "Grades 1–5, more scaffolding"
                      : "Grades 4–9, full demand"
                }
                selected={!tierSuspended && draft.tier === tier}
                disabled={tierSuspended}
                onSelect={() => onChange({ ...draft, tier })}
              />
            ))}
          </div>
        </div>
      )}


      {/* Paper — left/right carousel, shared with the bundle configurator */}
      <div className="space-y-2.5">
        <GroupLabel note="Swipe or use ← →">Paper</GroupLabel>
        <PaperCarousel
          papers={config.papers.map((paper) => {
            const availability = paperAvailability(paper.id);
            return {
              id: paper.id,
              label: paper.label,
              summary: paper.summary,
              available: availability === "available",
              unavailableLabel:
                availability === "temporarily_unavailable"
                  ? TEMPORARILY_UNAVAILABLE_LABEL
                  : undefined,
            };
          })}

          value={draft.paperId}
          onChange={(paperId) => onChange({ ...draft, paperId })}
        />
      </div>

      {/* Selection summary */}
      {!compact && (
        <div className="rounded-2xl border border-border/60 bg-card/70 p-4">
          <GroupLabel>Your selection</GroupLabel>
          {selection ? (
            <>
              <p className="mt-2 text-sm font-medium">
                GCSE {selection.subject} · {selection.paperLabel}
              </p>
              <p className="text-xs text-muted-foreground">
                {selection.boardStyle}
                {selection.tier ? ` · ${selection.tier} tier` : ""}
              </p>
              <ul className="mt-3 space-y-1.5">
                {variantIncludes(selection).map((item) => (
                  <li key={item} className="flex items-start gap-2 text-xs text-muted-foreground">
                    <Check className="h-3.5 w-3.5 text-success mt-0.5 shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-2 text-xs text-muted-foreground">
              {resolution.reason ?? "Pick your options to see what you'll get."}
            </p>
          )}
        </div>
      )}

      <p className="flex items-start gap-1.5 text-[11px] leading-snug text-muted-foreground/80">
        <Info className="h-3.5 w-3.5 mt-px shrink-0" />
        {INDEPENDENCE_NOTE}
      </p>
    </div>
  );
}
