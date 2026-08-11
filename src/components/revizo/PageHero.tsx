import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Shared page hero: eyebrow chip, serif headline, supporting line and an
 * optional note row. Keeps top-of-page typography consistent across the
 * progress pages so headings never look clipped or unfinished.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  note,
  actions,
  className,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  note?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("relative", className)}>
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-secondary/40 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />
            {eyebrow}
          </span>

          <h1 className="mt-4 font-serif text-h1 leading-[1.08] text-balance text-foreground">
            {title}
          </h1>

          {description && (
            <p className="mt-3 max-w-xl text-body-lg text-muted-foreground text-pretty">
              {description}
            </p>
          )}

          {note && <div className="mt-4 text-sm text-muted-foreground">{note}</div>}
        </div>

        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>

      <hr className="hairline mt-7" />
    </header>
  );
}
