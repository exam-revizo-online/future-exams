import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { CountdownChip } from "./CountdownChip";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

const links = [
  { label: "Past Papers", to: "/past-papers" as const },
  { label: "Tutors", to: "/tutors" as const },
  { label: "Predicted Papers", to: "/predicted" as const },
  { label: "Timetable", to: "/timetable" as const },
  { label: "Pricing", to: "/pricing" as const },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    queryClient.clear();
    setOpen(false);
    navigate({ to: "/" });
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <nav
        className={`flex w-full max-w-7xl items-center gap-4 rounded-2xl px-4 py-3 transition-all duration-500 ${
          scrolled ? "glass-strong" : "glass"
        }`}
      >
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <Logo size={32} withWordmark />
        </Link>

        <div className="hidden xl:flex">
          <CountdownChip />
        </div>

        <div className="ml-auto hidden md:flex items-center gap-5">
          {links.map((l) => (
            <Link key={l.label} to={l.to} className="text-sm text-muted-foreground hover:text-foreground transition-colors" activeProps={{ className: "text-foreground" }}>
              {l.label}
            </Link>
          ))}
        </div>

        <div className="ml-auto md:ml-0 flex items-center gap-2">
          {user ? (
            <>
              <Button asChild size="sm" variant="ghost" className="hidden md:inline-flex">
                <Link to="/dashboard">Dashboard</Link>
              </Button>
              <Button asChild size="sm" variant="ghost" className="hidden md:inline-flex">
                <Link to="/settings">Settings</Link>
              </Button>
              <Button size="sm" variant="ghost" onClick={handleSignOut} className="hidden md:inline-flex">
                Sign out
              </Button>
            </>
          ) : (
            <Button asChild size="sm" variant="ghost" className="hidden md:inline-flex">
              <Link to="/sign-in">Sign In</Link>
            </Button>
          )}
          <Button asChild size="sm" className="bg-brand-gradient text-primary-foreground border-0 hover:opacity-90 glow-blue">
            <Link to={user ? "/dashboard" : "/sign-up"}>{user ? "Dashboard" : "Get Started"}</Link>
          </Button>
          <button
            onClick={() => setOpen((v) => !v)}
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border/60"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="absolute top-20 left-4 right-4 glass-strong rounded-2xl p-4 md:hidden animate-fade-up">
          <div className="flex flex-col gap-3">
            {links.map((l) => (
              <Link key={l.label} to={l.to} className="text-sm text-foreground/90 py-1" onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link to="/dashboard" className="text-sm text-primary py-1" onClick={() => setOpen(false)}>Dashboard</Link>
                <Link to="/settings" className="text-sm text-foreground/90 py-1" onClick={() => setOpen(false)}>Settings</Link>
                <button onClick={handleSignOut} className="text-left text-sm text-muted-foreground py-1">Sign out</button>
              </>
            ) : (
              <Link to="/sign-in" className="text-sm text-primary py-1" onClick={() => setOpen(false)}>Sign in</Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
