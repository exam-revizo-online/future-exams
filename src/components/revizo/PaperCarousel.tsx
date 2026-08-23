/**
 * Premium left/right Paper navigator used everywhere a Practice Paper variant
 * is chosen (product page, purchase flow, bundle configurator).
 *
 * Only ONE paper-selection UI exists in the app — this one.
 */
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CarouselPaper {
  id: string;
  label: string;
  summary: string;
  /** false when this paper isn't written for the current board/tier yet. */
  available: boolean;
  /** Overrides the default "Coming soon" badge text when unavailable. */
  unavailableLabel?: string;
}


interface Props {
  papers: CarouselPaper[];
  value: string | null;
  onChange: (paperId: string) => void;
  className?: string;
}

/**
 * Arrows, swipe, keyboard and dot pagination. Arrow navigation skips papers
 * that aren't available for the current board/tier, but a locked paper can
 * still be reached from the dots so the "coming soon" state is visible.
 */
export function PaperCarousel({ papers, value, onChange, className }: Props) {
  const index = Math.max(
    0,
    papers.findIndex((p) => p.id === value),
  );
  const current = papers[index];
  const [direction, setDirection] = useState<1 | -1>(1);
  const touchX = useRef<number | null>(null);

  const step = (delta: 1 | -1) => {
    if (!papers.length) return;
    // Walk in `delta` direction until the next available paper (wrapping once).
    for (let hop = 1; hop <= papers.length; hop++) {
      const next = papers[(index + delta * hop + papers.length * hop) % papers.length];
      if (next && next.available && next.id !== value) {
        setDirection(delta);
        onChange(next.id);
        return;
      }
    }
    // Every other paper is locked: still move so the state is visible.
    const fallback = papers[(index + delta + papers.length) % papers.length];
    if (fallback) {
      setDirection(delta);
      onChange(fallback.id);
    }
  };

  // Re-trigger the slide animation whenever the selected paper changes.
  const [animKey, setAnimKey] = useState(0);
  useEffect(() => {
    setAnimKey((k) => k + 1);
  }, [value]);

  if (!papers.length || !current) return null;

  return (
    <div
      className={cn("select-none", className)}
      tabIndex={0}
      role="group"
      aria-label="Choose which paper you want"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          step(1);
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          step(-1);
        }
      }}
      onTouchStart={(e) => {
        touchX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touchX.current;
        touchX.current = null;
        const end = e.changedTouches[0]?.clientX;
        if (start == null || end == null) return;
        const dx = end - start;
        if (Math.abs(dx) < 40) return;
        step(dx < 0 ? 1 : -1);
      }}
    >
      <div className="rounded-2xl border border-border/60 bg-card/70 px-2 py-3 focus-within:ring-2 focus-within:ring-primary/40">
        <div className="flex items-center gap-1.5">
          <ArrowButton dir="prev" onClick={() => step(-1)} disabled={papers.length < 2} />

          <div className="flex-1 min-w-0 overflow-hidden text-center px-1">
            <div
              key={animKey}
              className="animate-[paper-slide_260ms_ease-out]"
              style={{ ["--paper-dx" as string]: direction === 1 ? "28px" : "-28px" }}
            >
              <div className="text-base sm:text-lg font-semibold leading-tight truncate">
                {current.label}
              </div>
              <div className="mt-0.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                Paper {index + 1} of {papers.length}
              </div>
              {!current.available && (
                <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                  <Lock className="h-3 w-3" /> {current.unavailableLabel ?? "Coming soon"}
                </div>
              )}

            </div>
          </div>

          <ArrowButton dir="next" onClick={() => step(1)} disabled={papers.length < 2} />
        </div>

        <p className="mt-2 px-3 text-center text-xs leading-snug text-muted-foreground min-h-[2.25rem]">
          {current.summary}
        </p>

        <div className="mt-2 flex items-center justify-center gap-2">
          {papers.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setDirection(i >= index ? 1 : -1);
                onChange(p.id);
              }}
              aria-label={`Select ${p.label}`}
              aria-current={p.id === value}
              className={cn(
                "h-6 min-w-6 px-1 grid place-items-center rounded-full transition-colors",
                p.id === value ? "bg-primary/20" : "hover:bg-muted",
              )}
            >
              <span
                className={cn(
                  "block h-2 w-2 rounded-full transition-colors",
                  p.id === value
                    ? "bg-primary"
                    : p.available
                      ? "bg-muted-foreground/40"
                      : "bg-muted-foreground/20",
                )}
              />
            </button>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes paper-slide {
          from { opacity: 0; transform: translateX(var(--paper-dx, 24px)); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}

function ArrowButton({
  dir,
  onClick,
  disabled,
}: {
  dir: "prev" | "next";
  onClick: () => void;
  disabled?: boolean;
}) {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === "prev" ? "Previous paper" : "Next paper"}
      className={cn(
        "h-11 w-11 shrink-0 grid place-items-center rounded-xl border border-border/60 bg-background/60",
        "transition-colors hover:border-primary/50 hover:text-primary active:scale-95",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
        disabled && "opacity-40 pointer-events-none",
      )}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}
