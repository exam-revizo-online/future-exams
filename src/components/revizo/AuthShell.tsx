import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Logo } from "@/components/revizo/Logo";
import { toast } from "sonner";

interface Props {
  title: string;
  subtitle: string;
  mode: "sign-in" | "sign-up";
  footer: ReactNode;
}

export function AuthShell({ title, subtitle, mode, footer }: Props) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // If already signed in (e.g. mobile returns here after OAuth), bounce to dashboard.
  useEffect(() => {
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled && data.session) navigate({ to: "/dashboard" });
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) navigate({ to: "/dashboard" });
    });
    return () => { cancelled = true; subscription.unsubscribe(); };
  }, [navigate]);

  // Poll for a session for up to ~5s. Mobile WebViews can be slow to persist tokens.
  const waitForSession = async (timeoutMs = 5000) => {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const { data } = await supabase.auth.getSession();
      if (data.session) return data.session;
      await new Promise((r) => setTimeout(r, 250));
    }
    return null;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAuthError(null);
    try {
      if (mode === "sign-up") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: { display_name: name || email.split("@")[0] },
          },
        });
        if (error) throw error;
        toast.success("Account created. Check your inbox to verify your email.");
        navigate({ to: "/verify-email" });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Welcome back to Revizo.");
        navigate({ to: "/dashboard" });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setAuthError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: `${window.location.origin}/dashboard`,
      });
      if (result.error) {
        const msg = result.error instanceof Error ? result.error.message : "Google sign-in failed";
        setAuthError(msg);
        toast.error(msg);
        return;
      }
      // Full-page redirect flow (common on mobile) — browser navigates away.
      if (result.redirected) return;

      // Token flow: wait for the session to be persisted before navigating.
      const session = await waitForSession();
      if (!session) {
        const msg =
          "Signed in with Google, but your browser blocked the session from being saved. " +
          "Try opening this page in your default browser (Safari/Chrome) instead of an in-app browser, " +
          "and ensure cookies/site data are enabled.";
        setAuthError(msg);
        toast.error("Couldn't save your session on this device");
        return;
      }
      navigate({ to: "/dashboard" });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Google sign-in failed";
      setAuthError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleApple = async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const result = await lovable.auth.signInWithOAuth("apple", {
        redirect_uri: `${window.location.origin}/dashboard`,
      });
      if (result.error) {
        const msg = result.error instanceof Error ? result.error.message : "Apple sign-in failed";
        setAuthError(msg);
        toast.error(msg);
        return;
      }
      if (result.redirected) return;
      const session = await waitForSession();
      if (!session) {
        const msg =
          "Signed in with Apple, but your browser blocked the session from being saved. " +
          "Try opening this page in your default browser instead of an in-app browser.";
        setAuthError(msg);
        toast.error("Couldn't save your session on this device");
        return;
      }
      navigate({ to: "/dashboard" });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Apple sign-in failed";
      setAuthError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-16 relative overflow-hidden">
      <div className="absolute inset-0 grid-bg pointer-events-none" />
      <div className="absolute -top-32 right-0 h-96 w-96 rounded-full bg-[radial-gradient(circle,oklch(0.55_0.27_295/0.3),transparent_60%)] blur-3xl" />
      <div className="absolute bottom-0 -left-32 h-96 w-96 rounded-full bg-[radial-gradient(circle,oklch(0.6_0.22_255/0.25),transparent_60%)] blur-3xl" />

      <div className="relative w-full max-w-md">
        <Link to="/" className="flex justify-center mb-6">
          <Logo size={44} withWordmark />
        </Link>

        <div className="glass-strong rounded-3xl p-8 glow-soft">
          <h1 className="text-2xl font-semibold tracking-tight text-center">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground text-center">{subtitle}</p>

          <Button
            type="button"
            variant="outline"
            className="mt-6 w-full glass border-border/60 h-11"
            onClick={handleGoogle}
            disabled={loading}
          >
            <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24">
              <path fill="#fff" d="M21.35 11.1H12v3.2h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.95s2.63-5.95 5.85-5.95c1.84 0 3.07.78 3.77 1.46l2.57-2.47C16.86 3.92 14.62 3 12 3 6.97 3 2.9 7.06 2.9 12.1S6.97 21.2 12 21.2c6.93 0 9.5-4.87 9.5-7.39 0-.5-.05-.88-.15-1.7z"/>
            </svg>
            Continue with Google
          </Button>

          <Button
            type="button"
            variant="outline"
            className="mt-3 w-full glass border-border/60 h-11"
            onClick={handleApple}
            disabled={loading}
          >
            <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M16.365 1.43c0 1.14-.46 2.23-1.21 3.02-.81.85-2.13 1.51-3.21 1.43-.13-1.11.43-2.27 1.16-3.04.82-.86 2.24-1.5 3.26-1.41zM20.5 17.13c-.55 1.28-.82 1.86-1.53 2.99-1 1.58-2.4 3.54-4.14 3.55-1.55.02-1.95-1.01-4.05-1-2.1.01-2.54 1.02-4.09 1-1.74-.02-3.07-1.79-4.07-3.37-2.8-4.42-3.1-9.6-1.37-12.36 1.23-1.96 3.17-3.11 4.99-3.11 1.86 0 3.03 1.02 4.57 1.02 1.5 0 2.41-1.02 4.56-1.02 1.62 0 3.35.88 4.58 2.4-4.03 2.21-3.37 7.98.55 9.9z"/>
            </svg>
            Continue with Apple
          </Button>

          {authError && (
            <Alert variant="destructive" className="mt-4">
              <AlertDescription className="text-xs leading-relaxed">{authError}</AlertDescription>
            </Alert>
          )}



          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border/60" /> OR <div className="h-px flex-1 bg-border/60" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === "sign-up" && (
              <div>
                <Label htmlFor="name" className="text-xs text-muted-foreground">Display name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 glass border-border/60" placeholder="Alex Patel" />
              </div>
            )}
            <div>
              <Label htmlFor="email" className="text-xs text-muted-foreground">Email</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5 glass border-border/60" placeholder="you@example.com" />
            </div>
            <div>
              <Label htmlFor="password" className="text-xs text-muted-foreground">Password</Label>
              <Input id="password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5 glass border-border/60" placeholder="At least 8 characters" />
            </div>
            <Button type="submit" disabled={loading} className="w-full h-11 bg-brand-gradient border-0 text-primary-foreground glow-blue">
              {loading ? "Please wait…" : mode === "sign-up" ? "Create account" : "Sign in"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">{footer}</p>
        </div>
      </div>
    </div>
  );
}
