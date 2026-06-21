import { useEffect, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import { recordRevisionActivity } from "@/lib/streak.functions";

type ActivityKind =
  | "flashcards"
  | "quiz"
  | "past_paper_view"
  | "past_paper_download"
  | "predicted_paper"
  | "task_revised";

const SENT_KEY = "revizo:streak:sentToday";

/**
 * Records a meaningful revision action once per day, per kind, for signed-in users.
 * Safe to call from any page mount. Best-effort — never throws.
 */
export function useRecordActivity(kind: ActivityKind) {
  const { user } = useAuth();
  const fire = useServerFn(recordRevisionActivity);
  const sent = useRef(false);

  useEffect(() => {
    if (!user || sent.current) return;
    const today = new Date().toISOString().slice(0, 10);
    let map: Record<string, string> = {};
    try {
      const raw = localStorage.getItem(SENT_KEY);
      if (raw) map = JSON.parse(raw);
    } catch { /* ignore */ }
    if (map[kind] === today) { sent.current = true; return; }
    sent.current = true;
    fire({ data: { kind } })
      .then(() => {
        map[kind] = today;
        try { localStorage.setItem(SENT_KEY, JSON.stringify(map)); } catch { /* ignore */ }
      })
      .catch(() => undefined);
  }, [user, kind, fire]);
}
