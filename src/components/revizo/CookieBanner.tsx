import { useEffect, useState } from "react";
import { X, Cookie } from "lucide-react";
import { Link } from "@tanstack/react-router";

const STORAGE_KEY = "revizo-cookie-consent-v1";
const OPEN_EVENT = "revizo:open-cookie-preferences";

type Consent = "optional" | "essential";

export function openCookiePreferences() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_EVENT));
  }
}

function saveConsent(value: Consent) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ value, at: new Date().toISOString() }),
    );
  } catch {}
  if (typeof window !== "undefined") {
    (window as unknown as { __revizoConsent?: Consent }).__revizoConsent = value;
  }
}

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) setVisible(true);
      else {
        const parsed = JSON.parse(raw) as { value?: Consent };
        (window as unknown as { __revizoConsent?: Consent }).__revizoConsent =
          parsed?.value ?? "essential";
      }
    } catch {
      setVisible(true);
    }
    const onOpen = () => setVisible(true);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  if (!visible) return null;

  const acceptOptional = () => {
    saveConsent("optional");
    setVisible(false);
  };
  const essentialOnly = () => {
    saveConsent("essential");
    setVisible(false);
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
                We use minimal cookies
              </h3>
              <button
                onClick={essentialOnly}
                aria-label="Close — keep essential cookies only"
                className="text-muted-foreground hover:text-foreground -mt-1 -mr-1 p-1 rounded-md hover:bg-white/[0.06]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
              Revizo uses essential cookies and local storage to keep you signed
              in, remember your study preferences, protect your account, and
              keep checkout working. We do not sell your data or run ad
              trackers. See our{" "}
              <Link to="/" className="underline hover:text-foreground">
                Privacy Policy
              </Link>
              .
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={acceptOptional}
                className="text-xs font-medium px-3 py-2 rounded-full bg-brand-gradient text-primary-foreground border-0 hover:opacity-90"
              >
                Accept optional cookies
              </button>
              <button
                onClick={essentialOnly}
                className="text-xs font-medium px-3 py-2 rounded-full border border-white/15 bg-white/[0.04] text-foreground hover:bg-white/[0.08]"
              >
                Essential only
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
