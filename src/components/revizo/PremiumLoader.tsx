/**
 * Premium branded loading screen.
 * Pulsing logo + shimmer bar + optional label. Use as a full-page or inline fallback.
 */
import { Logo } from "./Logo";

type Props = {
  label?: string;
  variant?: "full" | "inline";
  className?: string;
};

export function PremiumLoader({ label = "Loading", variant = "inline", className = "" }: Props) {
  const wrapper =
    variant === "full"
      ? "fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
      : "flex items-center justify-center py-16";

  return (
    <div className={`${wrapper} ${className}`} role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-5">
        {/* Pulsing logo with glow rings */}
        <div className="relative">
          <span className="absolute inset-0 -m-3 rounded-full bg-brand-gradient opacity-30 blur-2xl animate-pulse" />
          <span className="absolute inset-0 -m-1 rounded-full border border-primary/40 animate-ping" />
          <div className="relative h-14 w-14 rounded-2xl glass-strong flex items-center justify-center animate-[float_3s_ease-in-out_infinite]">
            <Logo size={28} />
          </div>
        </div>

        {/* Shimmer bar */}
        <div className="relative h-1.5 w-48 overflow-hidden rounded-full bg-secondary/60">
          <div className="absolute inset-y-0 -left-full w-full bg-gradient-to-r from-transparent via-primary to-transparent animate-[shimmer_1.6s_ease-in-out_infinite]" />
        </div>

        <p className="text-xs tracking-widest uppercase text-muted-foreground">{label}</p>
      </div>

      <style>{`
        @keyframes shimmer { 0% { transform: translateX(0); } 100% { transform: translateX(300%); } }
        @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
      `}</style>
    </div>
  );
}
