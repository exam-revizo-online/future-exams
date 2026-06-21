import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import { getMyThemePreference, setMyThemePreference } from "@/lib/theme.functions";

export type ThemeChoice = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

type Ctx = {
  theme: ThemeChoice;
  resolved: ResolvedTheme;
  setTheme: (t: ThemeChoice) => void;
};

const ThemeContext = createContext<Ctx | null>(null);
const STORAGE_KEY = "revizo-theme";

function systemPrefersDark(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function resolve(choice: ThemeChoice): ResolvedTheme {
  if (choice === "system") return systemPrefersDark() ? "dark" : "light";
  return choice;
}

function applyTheme(resolved: ResolvedTheme) {
  if (typeof document === "undefined") return;
  const html = document.documentElement;
  html.classList.toggle("dark", resolved === "dark");
  html.style.colorScheme = resolved;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const fetchPref = useServerFn(getMyThemePreference);
  const savePref = useServerFn(setMyThemePreference);

  const [theme, setThemeState] = useState<ThemeChoice>(() => {
    if (typeof window === "undefined") return "system";
    const v = window.localStorage.getItem(STORAGE_KEY);
    return v === "light" || v === "dark" || v === "system" ? v : "system";
  });
  const [resolved, setResolved] = useState<ResolvedTheme>(() => resolve(theme));

  // Apply on every theme change + listen to system changes when in system mode.
  useEffect(() => {
    const r = resolve(theme);
    setResolved(r);
    applyTheme(r);
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      const nr: ResolvedTheme = mq.matches ? "dark" : "light";
      setResolved(nr);
      applyTheme(nr);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [theme]);

  // Pull profile preference once signed in, only if user hasn't already set one locally.
  useEffect(() => {
    if (!user) return;
    const localHas = typeof window !== "undefined" && window.localStorage.getItem(STORAGE_KEY);
    if (localHas) return;
    fetchPref()
      .then((res) => {
        if (res?.theme && (res.theme === "light" || res.theme === "dark" || res.theme === "system")) {
          setThemeState(res.theme);
        }
      })
      .catch(() => undefined);
  }, [user, fetchPref]);

  const setTheme = useCallback(
    (t: ThemeChoice) => {
      setThemeState(t);
      try { window.localStorage.setItem(STORAGE_KEY, t); } catch { /* ignore */ }
      if (user) {
        savePref({ data: { theme: t } }).catch(() => undefined);
      }
    },
    [user, savePref]
  );

  return (
    <ThemeContext.Provider value={{ theme, resolved, setTheme }}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): Ctx {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    // Safe fallback during SSR / outside provider.
    return {
      theme: "system",
      resolved: "dark",
      setTheme: () => undefined,
    };
  }
  return ctx;
}
