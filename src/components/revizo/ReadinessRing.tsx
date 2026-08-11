/**
 * Shared readiness dial. Purely presentational: it renders whatever score the
 * readiness engine already calculated, so Progress, Tracker and Dashboard can
 * never draw different numbers.
 */
export function ReadinessRing({
  score,
  label,
  sublabel,
  size = 168,
}: {
  score: number;
  label?: string;
  sublabel?: string;
  size?: number;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const stroke = size < 120 ? 8 : 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-muted/50"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          className="stroke-primary"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.22,1,0.36,1)" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center px-3">
        <div>
          <div className="text-3xl sm:text-4xl font-semibold tabular-nums leading-none">
            {clamped}
            <span className="text-base text-muted-foreground">%</span>
          </div>
          {label && <div className="mt-1 text-xs font-medium">{label}</div>}
          {sublabel && (
            <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground mt-0.5">
              {sublabel}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function readinessState(score: number) {
  if (score >= 80) return { text: "Exam ready", tone: "text-emerald-400", ring: "border-emerald-400/40", bar: "bg-emerald-400" };
  if (score >= 55) return { text: "On track", tone: "text-primary", ring: "border-primary/40", bar: "bg-primary" };
  if (score >= 25) return { text: "Needs work", tone: "text-amber-400", ring: "border-amber-400/40", bar: "bg-amber-400" };
  return { text: "Not started", tone: "text-muted-foreground", ring: "border-border", bar: "bg-muted-foreground/60" };
}
