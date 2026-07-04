import { useEffect, useState } from "react";
import { X, Cookie, Settings2 } from "lucide-react";
import { Link } from "@tanstack/react-router";

const STORAGE_KEY = "revizo-cookie-consent-v2";
const OPEN_EVENT = "revizo:open-cookie-preferences";

type Consent = {
  essential: true; // always on
  analytics: boolean;
  savedAt: string;
};

export function openCookiePreferences() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_EVENT));
  }
}

function readConsent(): Consent | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Consent>;
    if (typeof parsed?.analytics !== "boolean") return null;
    return {
      essential: true,
      analytics: parsed.analytics,
      savedAt: parsed.savedAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function writeConsent(analytics: boolean) {
  const value: Consent = {
    essential: true,
    analytics,
    savedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {}
  if (typeof window !== "undefined") {
    (window as unknown as { __revizoConsent?: Consent }).__revizoConsent = value;
  }
}

export function CookieBanner() {
  const [visible, setVisible] = useState(false);
  const [managing, setManaging] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    const existing = readConsent();
    if (!existing) setVisible(true);
    else {
      (window as unknown as { __revizoConsent?: Consent }).__revizoConsent = existing;
      setAnalytics(existing.analytics);
    }
    const onOpen = () => {
      const cur = readConsent();
      setAnalytics(cur?.analytics ?? false);
      setManaging(true);
      setVisible(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  if (!visible) return null;

  const acceptAll = () => {
    writeConsent(true);
    setVisible(false);
    setManaging(false);
  };
  const rejectOptional = () => {
    writeConsent(false);
    setVisible(false);
    setManaging(false);
  };
  const savePrefs = () => {
    writeConsent(analytics);
    setVisible(false);
    setManaging(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Cookie preferences"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-1.5rem)] max-w-md"
    >
      <div className="glass-strong rounded-2xl border border-white/15 shadow-[0_20px_60px_-15px_oklch(0.5_0.27_295/0.6)] p-4 backdrop-blur-2xl">
        <div className="flex items-start gap-3">
          <span className="h-9 w-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
            <Cookie className="h-4 w-4" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">
                {managing ? "Manage cookie preferences" : "We use minimal cookies"}
              </h3>
              <button
                onClick={rejectOptional}
                aria-label="Close — keep essential cookies only"
                className="text-muted-foreground hover:text-foreground -mt-1 -mr-1 p-1 rounded-md hover:bg-white/[0.06]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!managing && (
              <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                Revizo uses minimal cookies. <span className="text-foreground/90">Essential cookies</span> are required to
                keep you signed in, secure your account, process purchases, and
                make the site work.{" "}
                <span className="text-foreground/90">Optional cookies</span>{" "}
                only help us understand which pages students use so we can
                improve Revizo. See our{" "}
                <Link to="/privacy-policy" className="underline hover:text-foreground">
                  Privacy Policy
                </Link>
                .
              </p>
            )}

            {managing && (
              <div className="mt-3 space-y-2">
                <div className="flex items-start justify-between gap-3 glass rounded-xl px-3 py-2">
                  <div>
                    <div className="text-xs font-medium text-foreground">Essential</div>
                    <div className="text-[11px] text-muted-foreground">
                      Login, security, purchases, core site functionality. Always on.
                    </div>
                  </div>
                  <span className="text-[10px] uppercase tracking-wider text-primary self-center">
                    Required
                  </span>
                </div>
                <label className="flex items-start justify-between gap-3 glass rounded-xl px-3 py-2 cursor-pointer">
                  <div>
                    <div className="text-xs font-medium text-foreground">Analytics & improvements</div>
                    <div className="text-[11px] text-muted-foreground">
                      Anonymous usage to help us fix bugs and improve pages.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 accent-primary"
                    checked={analytics}
                    onChange={(e) => setAnalytics(e.target.checked)}
                    aria-label="Toggle optional analytics cookies"
                  />
                </label>
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              {managing ? (
                <>
                  <button
                    onClick={savePrefs}
                    className="text-xs font-medium px-3 py-2 rounded-full bg-brand-gradient text-primary-foreground border-0 hover:opacity-90"
                  >
                    Save preferences
                  </button>
                  <button
                    onClick={acceptAll}
                    className="text-xs font-medium px-3 py-2 rounded-full border border-white/15 bg-white/[0.04] text-foreground hover:bg-white/[0.08]"
                  >
                    Accept all
                  </button>
                  <button
                    onClick={rejectOptional}
                    className="text-xs font-medium px-3 py-2 rounded-full border border-white/15 bg-white/[0.04] text-foreground hover:bg-white/[0.08]"
                  >
                    Reject optional
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={acceptAll}
                    className="text-xs font-medium px-3 py-2 rounded-full bg-brand-gradient text-primary-foreground border-0 hover:opacity-90"
                  >
                    Accept all
                  </button>
                  <button
                    onClick={rejectOptional}
                    className="text-xs font-medium px-3 py-2 rounded-full border border-white/15 bg-white/[0.04] text-foreground hover:bg-white/[0.08]"
                  >
                    Reject optional
                  </button>
                  <button
                    onClick={() => setManaging(true)}
                    className="text-xs font-medium px-3 py-2 rounded-full border border-white/15 bg-white/[0.04] text-foreground hover:bg-white/[0.08] inline-flex items-center gap-1.5"
                  >
                    <Settings2 className="h-3.5 w-3.5" /> Manage cookies
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
