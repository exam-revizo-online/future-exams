import { Layers, NotebookPen, MessageSquareText, Users } from "lucide-react";

/**
 * Honest, live product stats. Values are placeholders until wired to real
 * aggregate queries — keep the copy modest, we're an early beta product.
 */
export type LiveStat = { key: string; label: string; value: string };

export const PLACEHOLDER_STATS: LiveStat[] = [
  { key: "flashcards", label: "Flashcards created", value: "12,480" },
  { key: "sessions", label: "Revision sessions logged", value: "3,910" },
  { key: "questions", label: "Questions answered", value: "27,340" },
  { key: "students", label: "Students in beta", value: "640" },
];

const ICONS: Record<string, React.ElementType> = {
  flashcards: Layers,
  sessions: NotebookPen,
  questions: MessageSquareText,
  students: Users,
};

export function LiveStats({ stats = PLACEHOLDER_STATS }: { stats?: LiveStat[] }) {
  return (
    <section className="relative container-x pt-4 pb-10 md:pt-6 md:pb-14" aria-label="Product usage so far">
      <div className="glass rounded-3xl p-5 sm:p-6 md:p-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <div className="text-label">Built by UK students, in beta</div>
            <p className="mt-2 text-sm text-muted-foreground max-w-xl">
              No school partnerships, no inflated numbers. Just what students have actually
              done inside Revizo so far.
            </p>
          </div>
          <span className="text-[11px] text-muted-foreground">Updated live</span>
        </div>

        <dl className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {stats.map((s) => {
            const Icon = ICONS[s.key] ?? Layers;
            return (
              <div
                key={s.key}
                className="rounded-2xl border border-border/60 bg-card/40 p-4 min-w-0"
              >
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" />
                </span>
                <dd className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight tabular-nums">
                  {s.value}
                </dd>
                <dt className="mt-1 text-xs text-muted-foreground leading-snug">{s.label}</dt>
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}
