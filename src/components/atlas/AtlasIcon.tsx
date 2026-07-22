import { cn } from "@/lib/utils";

/**
 * Atlas compass mark. Uses semantic tokens (primary + purple accent) so it
 * follows the Revizo design system in both light and dark themes.
 */
export function AtlasIcon({ className, size = 20 }: { className?: string; size?: number }) {
  return (
    <svg
      viewBox="0 0 40 40"
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="atlas-ring" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="hsl(220 90% 65%)" />
          <stop offset="60%" stopColor="hsl(265 85% 65%)" />
          <stop offset="100%" stopColor="hsl(295 85% 62%)" />
        </linearGradient>
        <linearGradient id="atlas-needle" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="hsl(220 95% 72%)" />
          <stop offset="100%" stopColor="hsl(285 90% 65%)" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="17" fill="none" stroke="url(#atlas-ring)" strokeWidth="2.5" />
      <circle cx="20" cy="20" r="12.5" fill="none" stroke="url(#atlas-ring)" strokeWidth="1" opacity="0.4" />
      {/* Cardinal ticks */}
      {[0, 90, 180, 270].map((deg) => (
        <line
          key={deg}
          x1="20"
          y1="4.5"
          x2="20"
          y2="7.5"
          stroke="url(#atlas-ring)"
          strokeWidth="1.5"
          strokeLinecap="round"
          transform={`rotate(${deg} 20 20)`}
        />
      ))}
      {/* Compass needle */}
      <polygon points="20,8 24,20 20,17 16,20" fill="url(#atlas-needle)" />
      <polygon points="20,32 16,20 20,23 24,20" fill="hsl(220 20% 25%)" opacity="0.65" />
      <circle cx="20" cy="20" r="2" fill="hsl(0 0% 100%)" />
    </svg>
  );
}
