import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import { setMyThemePreference } from "@/lib/theme.functions";

// Revizo is dark-only. The old "light" and "system" options were removed, 
// a bright white theme doesn't suit the brand. We keep the same public API
// so downstream code compiles, but every value resolves to "dark".
export type ThemeChoice = "dark";
export type ResolvedTheme = "dark";

type Ctx = {
  theme: ThemeChoice;
  resolved: ResolvedTheme;
  setTheme: (t: ThemeChoice) => void;
};

const ThemeContext = createContext<Ctx | null>(null);
const STORAGE_KEY = "revizo-theme";

function applyTheme() {
  if (typeof document === "undefined") return;
  const html = document.documentElement;
  html.classList.add("dark");
  html.classList.remove("light");
  html.style.colorScheme = "dark";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const savePref = useServerFn(setMyThemePreference);
  const [theme] = useState<ThemeChoice>("dark");

  useEffect(() => {
    applyTheme();
    // Clean up any legacy light preference so a returning visitor never
    // ends up on a stale "light" theme in localStorage.
    try {
      const v = window.localStorage.getItem(STORAGE_KEY);
      if (v !== "dark") window.localStorage.setItem(STORAGE_KEY, "dark");
    } catch { /* ignore */ }
  }, []);

  const setTheme = useCallback(
    (_t: ThemeChoice) => {
      applyTheme();
      try { window.localStorage.setItem(STORAGE_KEY, "dark"); } catch { /* ignore */ }
      if (user) {
        savePref({ data: { theme: "dark" } }).catch(() => undefined);
      }
    },
    [user, savePref]
  );

  return (
    <ThemeContext.Provider value={{ theme, resolved: "dark", setTheme }}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): Ctx {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return { theme: "dark", resolved: "dark", setTheme: () => undefined };
  }
  return ctx;
}
