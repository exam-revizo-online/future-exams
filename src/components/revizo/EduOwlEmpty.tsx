/**
 * EduOwl-led empty state.
 *
 * A small, reusable presentational component so every empty spot on Revizo
 * feels like the mascot is guiding the student, not a blank card.
 *
 * Pair the owl with a short line of copy and (optionally) a primary action.
 * Keep the copy warm, specific, and student-facing.
 */
import type { ReactNode } from "react";
import { AtlasIcon } from "@/components/atlas/AtlasIcon";

type Props = {
  /** Short heading, a single line the owl "says". */
  title: string;
  /** Optional supporting line. Keep it under ~120 chars. */
  description?: string;
  /** Optional CTA (usually a shadcn <Button asChild><Link/></Button>). */
  action?: ReactNode;
  /** Owl size, defaults to a compact 72px for card use. */
  owlSize?: number;
  /** Extra classes for the outer container. */
  className?: string;
  /** Layout: 'card' (glass panel) or 'inline' (no chrome). */
  variant?: "card" | "inline";
};

export function EduOwlEmpty({
  title,
  description,
  action,
  owlSize = 72,
  className = "",
  variant = "card",
}: Props) {
  const chrome =
    variant === "card"
      ? "glass rounded-2xl p-6 md:p-8"
      : "";
  return (
    <div
      className={`${chrome} flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left ${className}`}
    >
      <div className="shrink-0 relative">
        {/* subtle glow behind the owl so it reads as the focal point */}
        <div
          className="absolute inset-0 -z-10 blur-2xl opacity-60"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, oklch(0.6 0.24 285 / 0.35), transparent 70%)",
          }}
          aria-hidden
        />
        <div className="flex items-center justify-center rounded-2xl bg-gradient-to-br from-[hsl(220_90%_35%)] via-[hsl(265_85%_45%)] to-[hsl(295_85%_45%)] shadow-lg" style={{ width: owlSize, height: owlSize }}>
          <AtlasIcon size={Math.round(owlSize * 0.6)} />
        </div>
      </div>
      <div className="min-w-0 flex-1">
        {/* Speech-bubble style line the owl "says". */}
        <div className="relative inline-block max-w-full">
          <div className="text-base md:text-lg font-medium text-foreground">
            {title}
          </div>
        </div>
        {description && (
          <p className="text-sm text-muted-foreground mt-1.5 max-w-md mx-auto sm:mx-0">
            {description}
          </p>
        )}
        {action && (
          <div className="mt-4 flex flex-wrap gap-2 justify-center sm:justify-start">
            {action}
          </div>
        )}
      </div>
    </div>
  );
}
