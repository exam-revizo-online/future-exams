/**
 * EduOwl 3D-style illustrated mascot.
 * Pure SVG. Layered idle motion (blink, breathe, gaze) plus expressive
 * states driven by props: speaking (with amplitude for lip-sync), and
 * an emotion enum for happy / thinking / encouraging / curious / celebrating.
 */
import { useEffect, useRef, useState } from "react";

export type OwlEmotion =
  | "idle"
  | "happy"
  | "thinking"
  | "encouraging"
  | "curious"
  | "celebrating";

type Props = {
  size?: number;
  className?: string;
  /** Kept for API compatibility with existing call sites. Not used. */
  interactive?: boolean;
  /** Amplitude 0-1 driving beak movement. */
  amplitude?: number;
  /** When true, subtle head bob and open beak. */
  speaking?: boolean;
  /** Expressive state layered on top of idle motion. */
  emotion?: OwlEmotion;
  /** Disable all non-essential motion (respects prefers-reduced-motion). */
  reducedMotion?: boolean;
};

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const h = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", h);
    return () => mq.removeEventListener("change", h);
  }, []);
  return reduced;
}

export function EduOwl3D({
  size = 160,
  className = "",
  amplitude = 0,
  speaking = false,
  emotion = "idle",
  reducedMotion,
}: Props) {
  const prefersReduced = usePrefersReducedMotion();
  const still = reducedMotion ?? prefersReduced;

  const [blinking, setBlinking] = useState(false);
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [breath, setBreath] = useState(0);
  const raf = useRef<number | null>(null);
  const t0 = useRef<number>(0);

  // Blink (natural, occasional double-blink)
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const loop = () => {
      setBlinking(true);
      setTimeout(() => setBlinking(false), 130);
      if (Math.random() < 0.15) {
        setTimeout(() => {
          setBlinking(true);
          setTimeout(() => setBlinking(false), 120);
        }, 260);
      }
      const next = emotion === "thinking" ? 5200 : 3400 + Math.random() * 2200;
      id = setTimeout(loop, next);
    };
    id = setTimeout(loop, 1600);
    return () => clearTimeout(id);
  }, [emotion]);

  // Idle gaze
  useEffect(() => {
    if (still) return;
    const id = setInterval(() => {
      setGaze({ x: (Math.random() - 0.5) * 2.4, y: (Math.random() - 0.5) * 1.6 });
    }, 2800);
    return () => clearInterval(id);
  }, [still]);

  // Breathing loop
  useEffect(() => {
    if (still) return;
    t0.current = performance.now();
    const step = (now: number) => {
      const t = (now - t0.current) / 1000;
      setBreath(Math.sin(t * 1.4) * 0.5 + 0.5);
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [still]);

  // Beak opening: base + amplitude, gently smoothed
  const beakOpen = speaking ? 3 + amplitude * 9 : 0;

  // Emotion transforms
  const headTilt =
    emotion === "thinking" ? -6 :
    emotion === "curious" ? 4 :
    emotion === "encouraging" ? 2 : 0;
  const bodyBounce =
    emotion === "celebrating" ? Math.sin(performance.now() / 180) * 2 :
    speaking ? Math.sin(performance.now() / 260) * 0.6 : 0;
  const wingFlap = emotion === "celebrating" ? Math.sin(performance.now() / 140) * 8 : 0;
  const browLift = emotion === "curious" ? -2 : 0;
  const smile = emotion === "happy" || emotion === "celebrating";
  const gazeY = emotion === "thinking" ? -1.6 : gaze.y;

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

        <g style={{ transform: `translateY(${bodyBounce - breath * 1.2}px)`, transformOrigin: "100px 120px", transition: "transform 120ms linear" }}>
          <ellipse cx="100" cy="115" rx="62" ry={62 + breath * 0.8} fill="url(#owl-body)" />
          <ellipse cx="100" cy="128" rx="38" ry={44 + breath * 0.6} fill="url(#owl-belly)" opacity="0.95" />

          <g style={{ transform: `rotate(${-wingFlap}deg)`, transformOrigin: "60px 130px" }}>
            <path d="M 50 100 Q 32 130, 52 165 Q 70 155, 70 120 Z" fill="url(#owl-wing)" />
          </g>
          <g style={{ transform: `rotate(${wingFlap}deg)`, transformOrigin: "140px 130px" }}>
            <path d="M 150 100 Q 168 130, 148 165 Q 130 155, 130 120 Z" fill="url(#owl-wing)" />
          </g>

          <path d="M 84 172 q 0 8 -8 10 m 8 -10 q 4 8 0 14 m 0 -14 q 8 4 14 0" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M 116 172 q 0 8 8 10 m -8 -10 q -4 8 0 14 m 0 -14 q -8 4 -14 0" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" fill="none" />

          <g style={{ transform: `rotate(${headTilt}deg)`, transformOrigin: "100px 90px", transition: "transform 320ms cubic-bezier(.2,.7,.2,1)" }}>
            <path d="M 58 50 L 70 30 L 78 55 Z" fill="#5b21b6" />
            <path d="M 142 50 L 130 30 L 122 55 Z" fill="#5b21b6" />

            <ellipse cx="100" cy="78" rx="58" ry="52" fill="url(#owl-body)" />
            <ellipse cx="100" cy="82" rx="44" ry="38" fill="url(#owl-face)" />

            {/* Brows */}
            <path d={`M 70 ${62 + browLift} q 12 -6 24 0`} stroke="#5b21b6" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity={emotion === "curious" || emotion === "thinking" ? 0.9 : 0} />
            <path d={`M 106 ${62 + browLift} q 12 -6 24 0`} stroke="#5b21b6" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity={emotion === "curious" || emotion === "thinking" ? 0.9 : 0} />

            <circle cx="82" cy="76" r="16" fill="#fff" />
            <circle cx="118" cy="76" r="16" fill="#fff" />

            <circle cx={82 + gaze.x} cy={76 + gazeY} r={blinking ? 0.5 : 7} fill="#0f172a" />
            <circle cx={118 + gaze.x} cy={76 + gazeY} r={blinking ? 0.5 : 7} fill="#0f172a" />
            {!blinking && (
              <>
                <circle cx={84 + gaze.x} cy={74 + gazeY} r="2" fill="#fff" />
                <circle cx={120 + gaze.x} cy={74 + gazeY} r="2" fill="#fff" />
              </>
            )}
            {blinking && (
              <>
                <rect x="66" y="72" width="32" height="8" rx="4" fill="url(#owl-face)" />
                <rect x="102" y="72" width="32" height="8" rx="4" fill="url(#owl-face)" />
              </>
            )}

            {/* Beak: opens vertically while speaking */}
            <path
              d={`M 92 96 L 100 ${110 + beakOpen} L 108 96 Z`}
              fill="#f59e0b"
              stroke="#b45309"
              strokeWidth="0.8"
              style={{ transition: speaking ? "none" : "d 200ms ease" }}
            />
            {speaking && beakOpen > 4 && (
              <path d={`M 94 ${104 + beakOpen * 0.4} q 6 3 12 0`} stroke="#7c2d12" strokeWidth="1" fill="#450a0a" opacity="0.55" />
            )}

            {/* Cheeks (brighter when happy) */}
            <circle cx="70" cy="98" r="3.5" fill="#fb7185" opacity={smile ? 0.75 : 0.5} />
            <circle cx="130" cy="98" r="3.5" fill="#fb7185" opacity={smile ? 0.75 : 0.5} />

            {/* Smile line */}
            {smile && <path d="M 90 106 q 10 6 20 0" stroke="#b45309" strokeWidth="1.4" fill="none" strokeLinecap="round" />}

            <g transform="translate(100,30)">
              <polygon points="-26,-2 26,-2 26,4 -26,4" fill="#0f172a" />
              <polygon points="-32,4 32,4 0,18" fill="#0f172a" />
              <circle cx="0" cy="4" r="3" fill="#fbbf24" />
              <path d="M 0 4 q 16 6 18 16" stroke="#fbbf24" strokeWidth="2.2" fill="none" />
              <circle cx="18" cy="20" r="3" fill="#fbbf24" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
