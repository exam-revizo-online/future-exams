import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Clock, Lock, Sparkles, Zap } from "lucide-react";
import { getMyPriorityAccess, type PriorityAccessState } from "@/lib/priority-access.functions";

/**
 * Dashboard card showing priority (early) access status and which newly
 * released practice papers are already open to the student.
 */
export function PriorityAccessCard({ className = "" }: { className?: string }) {
  const fetchState = useServerFn(getMyPriorityAccess);
  const [state, setState] = useState<PriorityAccessState | null>(null);

  useEffect(() => {
    let cancel = false;
    fetchState()
      .then((d) => !cancel && setState(d as PriorityAccessState))
      .catch(() => !cancel && setState(null));
    return () => { cancel = true; };
  }, [fetchState]);

  if (!state) return null;
  if (!state.available.length && !state.upcoming.length && !state.eligible) return null;

  return (
    <section className={`glass rounded-3xl p-5 sm:p-6 space-y-4 ${className}`} aria-label="Priority access">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary" /> Priority access
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            {state.eligible
              ? state.source === "admin"
                ? "Admin account, every new paper opens for you first."
                : state.source === "bundle"
                  ? "Bundle owner perk, you get new papers before general release."
                  : "You have priority access to new releases."
              : "Buy any bundle to unlock new practice papers before general release."}
          </p>
        </div>
        {state.eligible && (
          <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-brand-gradient px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-primary-foreground">
            <Sparkles className="h-3 w-3" /> Early
          </span>
        )}
      </div>

      {state.available.length > 0 && (
        <ul className="space-y-2">
          {state.available.slice(0, 4).map((r) => (
            <li key={r.product_key} className="rounded-2xl bg-secondary/40 px-3 py-2 text-sm">
              <div className="font-medium truncate">{r.title}</div>
              <div className="text-[11px] text-muted-foreground">
                {[r.exam_board, r.qualification, r.subject].filter(Boolean).join(" · ")}
              </div>
            </li>
          ))}
        </ul>
      )}

      {state.upcoming.length > 0 && (
        <ul className="space-y-2">
          {state.upcoming.slice(0, 3).map((r) => (
            <li
              key={r.product_key}
              className="rounded-2xl border border-border/50 px-3 py-2 text-sm flex items-center gap-2 text-muted-foreground"
            >
              {state.eligible ? <Clock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              <span className="truncate flex-1">{r.title}</span>
              <span className="text-[11px] shrink-0">
                {new Date(state.eligible ? r.priority_release_at : r.public_release_at).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
