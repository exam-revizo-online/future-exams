import { useEffect, useState } from "react";

export function useCountdown(targetIso: string) {
  // SSR-safe: start at the target (diff=0) so server and first client render
  // produce identical HTML. Real countdown starts after mount.
  const [now, setNow] = useState(() => new Date(targetIso).getTime());
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  const diff = Math.max(0, new Date(targetIso).getTime() - now);
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  const secs = Math.floor((diff % 60_000) / 1000);

  const urgency: "far" | "near" | "critical" =
    diff < 86_400_000 ? "critical" : diff < 7 * 86_400_000 ? "near" : "far";

  return { days, hours, mins, secs, diff, urgency };
}
