/**
 * EduOwl 3D-style illustrated mascot.
 * Pure SVG, static in place. The only motion is a calm, occasional
 * eye blink — no floating, no head bob, no wing flap, no parallax.
 */
import { useEffect, useState } from "react";

type Props = {
  size?: number;
  className?: string;
  /** Kept for API compatibility with existing call sites. Not used. */
  interactive?: boolean;
};

export function EduOwl3D({ size = 160, className = "" }: Props) {
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    const id = setInterval(() => {
      setBlinking(true);
      setTimeout(() => setBlinking(false), 140);
    }, 4200);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      className={`relative inline-block ${className}`}
      style={{ width: size, height: size }}
      aria-label="EduOwl mascot"
    >
      <svg
        viewBox="0 0 200 200"
        width={size}
        height={size}
        className="relative drop-shadow-[0_12px_24px_rgba(0,0,0,0.35)]"
      >
        <defs>
          <radialGradient id="owl-body" cx="0.4" cy="0.35" r="0.85">
            <stop offset="0%" stopColor="#a78bfa" />
            <stop offset="55%" stopColor="#7c3aed" />
            <stop offset="100%" stopColor="#4c1d95" />
          </radialGradient>
          <radialGradient id="owl-belly" cx="0.5" cy="0.4" r="0.7">
            <stop offset="0%" stopColor="#fef3c7" />
            <stop offset="100%" stopColor="#fbbf24" />
          </radialGradient>
          <radialGradient id="owl-face" cx="0.5" cy="0.45" r="0.6">
            <stop offset="0%" stopColor="#fffbeb" />
            <stop offset="100%" stopColor="#fcd34d" />
          </radialGradient>
          <linearGradient id="owl-wing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#5b21b6" />
          </linearGradient>
        </defs>

        <ellipse cx="100" cy="186" rx="44" ry="6" fill="rgba(0,0,0,0.35)" />
        <ellipse cx="100" cy="115" rx="62" ry="62" fill="url(#owl-body)" />
        <ellipse cx="100" cy="128" rx="38" ry="44" fill="url(#owl-belly)" opacity="0.95" />

        <path d="M 50 100 Q 32 130, 52 165 Q 70 155, 70 120 Z" fill="url(#owl-wing)" />
        <path d="M 150 100 Q 168 130, 148 165 Q 130 155, 130 120 Z" fill="url(#owl-wing)" />

        <path d="M 84 172 q 0 8 -8 10 m 8 -10 q 4 8 0 14 m 0 -14 q 8 4 14 0" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M 116 172 q 0 8 8 10 m -8 -10 q -4 8 0 14 m 0 -14 q -8 4 -14 0" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" fill="none" />

        <g>
          <path d="M 58 50 L 70 30 L 78 55 Z" fill="#5b21b6" />
          <path d="M 142 50 L 130 30 L 122 55 Z" fill="#5b21b6" />

          <ellipse cx="100" cy="78" rx="58" ry="52" fill="url(#owl-body)" />
          <ellipse cx="100" cy="82" rx="44" ry="38" fill="url(#owl-face)" />

          <circle cx="82" cy="76" r="16" fill="#fff" />
          <circle cx="118" cy="76" r="16" fill="#fff" />

          <circle cx="82" cy="76" r={blinking ? 0.5 : 7} fill="#0f172a" />
          <circle cx="118" cy="76" r={blinking ? 0.5 : 7} fill="#0f172a" />
          {!blinking && (
            <>
              <circle cx="84" cy="74" r="2" fill="#fff" />
              <circle cx="120" cy="74" r="2" fill="#fff" />
            </>
          )}
          {blinking && (
            <>
              <rect x="66" y="72" width="32" height="8" rx="4" fill="url(#owl-face)" />
              <rect x="102" y="72" width="32" height="8" rx="4" fill="url(#owl-face)" />
            </>
          )}

          <path d="M 92 96 L 100 110 L 108 96 Z" fill="#f59e0b" stroke="#b45309" strokeWidth="0.8" />
          <circle cx="70" cy="98" r="3.5" fill="#fb7185" opacity="0.55" />
          <circle cx="130" cy="98" r="3.5" fill="#fb7185" opacity="0.55" />

          <g transform="translate(100,30)">
            <polygon points="-26,-2 26,-2 26,4 -26,4" fill="#0f172a" />
            <polygon points="-32,4 32,4 0,18" fill="#0f172a" />
            <circle cx="0" cy="4" r="3" fill="#fbbf24" />
            <path d="M 0 4 q 16 6 18 16" stroke="#fbbf24" strokeWidth="2.2" fill="none" />
            <circle cx="18" cy="20" r="3" fill="#fbbf24" />
          </g>
        </g>
      </svg>
    </div>
  );
}
