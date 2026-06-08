import { useEffect, useState } from "react";
import { useUser } from "@clerk/tanstack-react-start";
import { useServerFn } from "@tanstack/react-start";
import { triggerWelcomeEmailIfNew } from "@/lib/email/preferences.functions";

const STORAGE_KEY = "revizo:welcomed";

function playWelcomeChime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;

    // Pleasant ascending sparkle: C5, E5, G5, C6
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.gain.exponentialRampToValueAtTime(0.5, now + 0.05);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
    master.connect(ctx.destination);

    notes.forEach((freq, i) => {
      const start = now + i * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.value = 0.0001;
      gain.gain.exponentialRampToValueAtTime(0.35, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.4);
      osc.connect(gain).connect(master);
      osc.start(start);
      osc.stop(start + 1.5);

      // Shimmer harmonic
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = "triangle";
      osc2.frequency.value = freq * 2;
      gain2.gain.value = 0.0001;
      gain2.gain.exponentialRampToValueAtTime(0.12, start + 0.03);
      gain2.gain.exponentialRampToValueAtTime(0.0001, start + 1.2);
      osc2.connect(gain2).connect(master);
      osc2.start(start);
      osc2.stop(start + 1.3);
    });

    setTimeout(() => ctx.close().catch(() => {}), 2600);
  } catch {
    // ignore
  }
}

export function WelcomeOverlay() {
  const { user, isLoaded } = useUser();
  const [show, setShow] = useState(false);
  const fireWelcome = useServerFn(triggerWelcomeEmailIfNew);

  useEffect(() => {
    if (!isLoaded || !user) return;
    if (typeof window === "undefined") return;
    const key = `${STORAGE_KEY}:${user.id}`;
    if (localStorage.getItem(key)) return;

    // Only greet brand-new accounts (created within the last 5 minutes)
    const createdAt = user.createdAt ? new Date(user.createdAt).getTime() : 0;
    const isNew = createdAt > 0 && Date.now() - createdAt < 5 * 60 * 1000;
    if (!isNew) {
      localStorage.setItem(key, "1");
      return;
    }

    localStorage.setItem(key, "1");
    setShow(true);
    playWelcomeChime();
    // Fire-and-forget welcome email — server gates on welcome_sent_at so it
    // never double-sends and failures are logged, not thrown.
    fireWelcome().catch(() => {});
    const t = setTimeout(() => setShow(false), 3200);
    return () => clearTimeout(t);
  }, [isLoaded, user, fireWelcome]);

  if (!show) return null;

  const name = user?.firstName ? `, ${user.firstName}` : "";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none animate-welcome-fade"
      aria-live="polite"
    >
      <div className="absolute inset-0 bg-black/50 backdrop-blur-md" />
      {/* Sparkles */}
      {Array.from({ length: 18 }).map((_, i) => (
        <span
          key={i}
          className="absolute h-1.5 w-1.5 rounded-full bg-white/90 animate-welcome-spark"
          style={{
            left: `${50 + (Math.random() - 0.5) * 70}%`,
            top: `${50 + (Math.random() - 0.5) * 50}%`,
            animationDelay: `${Math.random() * 0.5}s`,
            boxShadow: "0 0 12px rgba(255,255,255,0.9)",
          }}
        />
      ))}
      <div className="relative text-center px-6 animate-welcome-pop">
        <div className="inline-block rounded-3xl px-8 py-6 sm:px-12 sm:py-8 glass-strong border border-white/20 shadow-2xl">
          <p className="text-sm uppercase tracking-[0.3em] text-white/70 mb-3">Welcome</p>
          <h1 className="text-4xl sm:text-6xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-purple-200 to-blue-200 drop-shadow-[0_4px_30px_rgba(168,85,247,0.5)]">
            Welcome to Revizo{name}!
          </h1>
          <p className="mt-3 text-white/80">Let's ace your exams. 🎓</p>
        </div>
      </div>
    </div>
  );
}
