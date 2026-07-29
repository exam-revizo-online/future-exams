import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { listMyStudySessions, type StudySessionRow } from "@/lib/study-log.functions";

/**
 * Shared study-session fetch for the dashboard. The dashboard uses the session
 * count to decide how much of the interface to reveal, so several cards need
 * the same data. Fetch it once here and pass it down.
 */
export function useStudySessions() {
  const fetchSessions = useServerFn(listMyStudySessions);
  const [sessions, setSessions] = useState<StudySessionRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancel = false;
    fetchSessions()
      .then((d) => { if (!cancel) { setSessions((d ?? []) as StudySessionRow[]); setLoading(false); } })
      .catch(() => { if (!cancel) { setSessions([]); setLoading(false); } });
    return () => { cancel = true; };
  }, [fetchSessions]);

  return { sessions, loading, count: sessions.length };
}
