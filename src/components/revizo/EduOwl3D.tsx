/**
 * EduOwl 3D-style illustrated mascot.
 * Pure SVG with layered gradients for a 2.5D look, plus parallax + idle
 * animations: floating body, blinking eyes, slow head bob, occasional wing flap.
 * Tracks the pointer for a subtle eye-following effect.
 */
import { useEffect, useRef, useState } from "react";

type Props = {
  size?: number;
  className?: string;
  interactive?: boolean;
};

export function EduOwl3D({ size = 160, className = "", interactive = true }: Props) {
  const ref = useRef<SVGSVGElement | null>(null);
  const [eye, setEye] = useState({ x: 0, y: 0 });
  const [blinking, setBlinking] = useState(false);
  const [waving, setWaving] = useState(false);

  // Pointer-follow eyes
  useEffect(() => {
    if (!interactive) return;
    const onMove = (e: MouseEvent) => {
      const el = ref.current; if (!el) return;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = (e.clientX - cx) / (window.innerWidth / 2);
      const dy = (e.clientY - cy) / (window.innerHeight / 2);
      setEye({ x: Math.max(-1, Math.min(1, dx)) * 3, y: Math.max(-1, Math.min(1, dy)) * 2 });
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [interactive]);

  // Blink loop
  useEffect(() => {
    const id = setInterval(() => {
      setBlinking(true);
      setTimeout(() => setBlinking(false), 140);
    }, 3800);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      className={`relative inline-block cursor-pointer ${className}`}
      style={{ width: size, height: size }}
      onClick={() => { setWaving(true); setTimeout(() => setWaving(false), 800); }}
      aria-label="EduOwl mascot"
    >
      {/* Soft ambient glow */}
      <div className="absolute inset-0 -m-4 rounded-full bg-brand-gradient opacity-25 blur-2xl pointer-events-none" />

      <svg
        ref={ref}
        viewBox="0 0 200 200"
        width={size}
        height={size}
        className="relative animate-[owl-float_4.5s_ease-in-out_infinite] drop-shadow-[0_12px_24px_rgba(0,0,0,0.35)]"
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

        {/* Shadow */}
        <ellipse cx="100" cy="186" rx="44" ry="6" fill="rgba(0,0,0,0.35)" />

        {/* Body */}
        <ellipse cx="100" cy="115" rx="62" ry="62" fill="url(#owl-body)" />

        {/* Belly highlight */}
        <ellipse cx="100" cy="128" rx="38" ry="44" fill="url(#owl-belly)" opacity="0.95" />

        {/* Left wing */}
        <path
          d="M 50 100 Q 32 130, 52 165 Q 70 155, 70 120 Z"
          fill="url(#owl-wing)"
          style={{
            transformOrigin: "55px 110px",
            transform: waving ? "rotate(-30deg)" : "rotate(0deg)",
            transition: "transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
          }}
        />
        {/* Right wing */}
        <path d="M 150 100 Q 168 130, 148 165 Q 130 155, 130 120 Z" fill="url(#owl-wing)" />

        {/* Feet */}
        <path d="M 84 172 q 0 8 -8 10 m 8 -10 q 4 8 0 14 m 0 -14 q 8 4 14 0" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M 116 172 q 0 8 8 10 m -8 -10 q -4 8 0 14 m 0 -14 q -8 4 -14 0" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" fill="none" />

        {/* Head + face plate */}
        <g style={{ transformOrigin: "100px 80px" }} className="animate-[owl-bob_5s_ease-in-out_infinite]">
          {/* Ear tufts */}
          <path d="M 58 50 L 70 30 L 78 55 Z" fill="#5b21b6" />
          <path d="M 142 50 L 130 30 L 122 55 Z" fill="#5b21b6" />

          {/* Head */}
          <ellipse cx="100" cy="78" rx="58" ry="52" fill="url(#owl-body)" />

          {/* Face disc */}
          <ellipse cx="100" cy="82" rx="44" ry="38" fill="url(#owl-face)" />

          {/* Eyes — outer */}
          <circle cx="82" cy="76" r="16" fill="#fff" />
          <circle cx="118" cy="76" r="16" fill="#fff" />

          {/* Pupils */}
          <circle cx={82 + eye.x} cy={76 + eye.y} r={blinking ? 0.5 : 7} fill="#0f172a" />
          <circle cx={118 + eye.x} cy={76 + eye.y} r={blinking ? 0.5 : 7} fill="#0f172a" />
          {/* Pupil sparkle */}
          {!blinking && (
            <>
              <circle cx={84 + eye.x} cy={74 + eye.y} r="2" fill="#fff" />
              <circle cx={120 + eye.x} cy={74 + eye.y} r="2" fill="#fff" />
            </>
          )}
          {/* Blink lid */}
          {blinking && (
            <>
              <rect x="66" y="72" width="32" height="8" rx="4" fill="url(#owl-face)" />
              <rect x="102" y="72" width="32" height="8" rx="4" fill="url(#owl-face)" />
            </>
          )}

          {/* Beak */}
          <path d="M 92 96 L 100 110 L 108 96 Z" fill="#f59e0b" stroke="#b45309" strokeWidth="0.8" />

          {/* Tiny cheeks */}
          <circle cx="70" cy="98" r="3.5" fill="#fb7185" opacity="0.55" />
          <circle cx="130" cy="98" r="3.5" fill="#fb7185" opacity="0.55" />

          {/* Graduation cap */}
          <g transform="translate(100,30)">
            <polygon points="-26,-2 26,-2 26,4 -26,4" fill="#0f172a" />
            <polygon points="-32,4 32,4 0,18" fill="#0f172a" />
            <circle cx="0" cy="4" r="3" fill="#fbbf24" />
            <path d="M 0 4 q 16 6 18 16" stroke="#fbbf24" strokeWidth="2.2" fill="none" />
            <circle cx="18" cy="20" r="3" fill="#fbbf24" />
          </g>
        </g>

        {/* Floating sparkles */}
        <g className="animate-[owl-sparkle_3s_ease-in-out_infinite]" opacity="0.9">
          <circle cx="40" cy="40" r="1.6" fill="#fcd34d" />
          <circle cx="170" cy="60" r="1.2" fill="#a78bfa" />
          <circle cx="160" cy="20" r="1.4" fill="#fcd34d" />
        </g>
      </svg>

      <style>{`
        @keyframes owl-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        @keyframes owl-bob { 0%, 100% { transform: rotate(0deg); } 25% { transform: rotate(-3deg); } 75% { transform: rotate(3deg); } }
        @keyframes owl-sparkle { 0%, 100% { opacity: 0.3; transform: translateY(0); } 50% { opacity: 1; transform: translateY(-3px); } }
      `}</style>
    </div>
  );
}
