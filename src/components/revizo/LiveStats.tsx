import { Layers, NotebookPen, MessageSquareText, Users } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getLiveStats } from "@/lib/stats.functions";

/**
 * Honest, live product stats pulled from real database aggregates.
 * We're an early beta product, so we show the real numbers even when low.
 */
export type LiveStat = { key: string; label: string; value: string };

const ICONS: Record<string, React.ElementType> = {
  papers: Layers,
  sessions: NotebookPen,
  questions: MessageSquareText,
  students: Users,
};

const LABELS: Record<string, string> = {
  sessions: "Revision sessions logged",
  questions: "Questions answered",
  students: "Students in beta",
  papers: "Practice papers unlocked",
};

const ORDER = ["sessions", "questions", "students", "papers"] as const;

const fmt = (n: number) => n.toLocaleString("en-GB");

export function LiveStats() {
  const fetchStats = useServerFn(getLiveStats);
  const { data } = useQuery({
    queryKey: ["live-stats"],
    queryFn: () => fetchStats(),
    staleTime: 1000 * 60 * 60 * 3, // refresh every few hours
    gcTime: 1000 * 60 * 60 * 6,
  });

  const stats: LiveStat[] = ORDER.map((key) => ({
    key,
    label: LABELS[key],
    value: fmt(data?.[key] ?? 0),
  }));

  return (
    <section className="relative container-x pt-4 pb-10 md:pt-6 md:pb-14" aria-label="Product usage so far">
      <div className="glass rounded-3xl p-5 sm:p-6 md:p-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <div className="text-label">We're just getting started</div>
            <p className="mt-2 text-sm text-muted-foreground max-w-xl">
              No school partnerships, no inflated numbers. Here's exactly what real students have
              logged inside Revizo so far.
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
