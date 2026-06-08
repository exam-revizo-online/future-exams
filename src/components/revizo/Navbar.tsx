import { useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Menu, X, LogOut } from "lucide-react";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { useClerk } from "@clerk/tanstack-react-start";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";

const navLinks = [
  { label: "Past Papers", to: "/past-papers" as const },
  { label: "Predicted Papers", to: "/predicted" as const },
  { label: "Bundles", to: "/bundles" as const },
  { label: "Flashcards", to: "/flashcards" as const },
  { label: "Boundaries", to: "/grade-boundaries" as const },
  { label: "Timetable", to: "/timetable" as const },
  { label: "Tutors", to: "/tutors" as const },
];

const authedLinks = [
  { label: "Dashboard", to: "/dashboard" as const },
  { label: "EduOwl", to: "/eduowl" as const },
  { label: "Settings", to: "/settings" as const },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [showSignOut, setShowSignOut] = useState(false);
  const { user } = useAuth();
  const clerk = useClerk();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const handleSignOut = async () => {
    try { await clerk.signOut(); } catch (e) { console.warn("clerk signOut", e); }
    try { await supabase.auth.signOut(); } catch (e) { console.warn("supabase signOut", e); }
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

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const isActive = (to: string) =>
    to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(to + "/");

  const allLinks = user ? [...navLinks, ...authedLinks] : navLinks;

  return (
    <header className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <nav
        className={`flex w-full max-w-7xl items-center gap-2 rounded-2xl pl-4 pr-2 transition-all duration-500 ${
          scrolled ? "glass-strong" : "glass"
        }`}
        style={{ height: 64 }}
      >
        <Link to="/" className="flex items-center gap-2 shrink-0 mr-2">
          <Logo size={28} withWordmark />
        </Link>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-1 ml-2">
          {allLinks.map((l) => {
            const active = isActive(l.to);
            return (
              <Link
                key={l.to}
                to={l.to}
                className={`relative px-3.5 py-2 rounded-full text-sm whitespace-nowrap transition-all duration-300 ${
                  active
                    ? "text-foreground bg-white/[0.06] shadow-[inset_0_0_0_1px_oklch(1_0_0_/_0.08)]"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"
                }`}
              >
                {l.label}
                {active && (
                  <span className="absolute inset-x-3 -bottom-px h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent" />
                )}
              </Link>
            );
          })}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowSignOut(true)}
              className="hidden md:inline-flex whitespace-nowrap text-muted-foreground hover:text-foreground"
            >
              <LogOut className="h-4 w-4 mr-1.5" /> Sign out
            </Button>
          ) : (
            <>
              <Button asChild size="sm" variant="ghost" className="hidden md:inline-flex">
                <Link to="/sign-in">Sign in</Link>
              </Button>
              <Button
                asChild
                size="sm"
                className="hidden md:inline-flex bg-brand-gradient text-primary-foreground border-0 hover:opacity-90 rounded-full px-4 glow-blue"
              >
                <Link to="/sign-up">Get Started</Link>
              </Button>
            </>
          )}

          <button
            onClick={() => setOpen((v) => !v)}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border/60 bg-white/[0.03] hover:bg-white/[0.06] transition-colors"
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      <div
        className={`md:hidden fixed inset-x-4 top-24 origin-top transition-all duration-300 ${
          open ? "opacity-100 scale-100 pointer-events-auto" : "opacity-0 scale-95 pointer-events-none"
        }`}
      >
        <div className="glass-strong rounded-2xl p-4 max-h-[calc(100vh-7rem)] overflow-y-auto">
          <div className="flex flex-col">
            {allLinks.map((l) => {
              const active = isActive(l.to);
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  onClick={() => setOpen(false)}
                  className={`px-4 py-3 rounded-xl text-base transition-colors ${
                    active
                      ? "text-foreground bg-white/[0.06]"
                      : "text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
            <div className="h-px bg-border/60 my-2" />
            {user ? (
              <button
                onClick={() => { setOpen(false); setShowSignOut(true); }}
                className="flex items-center gap-2 px-4 py-3 rounded-xl text-base text-muted-foreground hover:text-foreground hover:bg-white/[0.04] text-left"
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            ) : (
              <>
                <Link
                  to="/sign-in"
                  onClick={() => setOpen(false)}
                  className="px-4 py-3 rounded-xl text-base text-muted-foreground hover:text-foreground"
                >
                  Sign in
                </Link>
                <Link
                  to="/sign-up"
                  onClick={() => setOpen(false)}
                  className="mt-2 px-4 py-3 rounded-xl text-base text-center bg-brand-gradient text-primary-foreground font-medium"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      <AlertDialog open={showSignOut} onOpenChange={setShowSignOut}>
        <AlertDialogContent className="glass-strong border border-white/15 shadow-2xl rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">Sign out</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure do you want to sign out? Your progress will be saved
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full border-white/15 bg-white/5 hover:bg-white/10 hover:text-foreground">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSignOut}
              className="rounded-full bg-brand-gradient text-primary-foreground border-0 hover:opacity-90"
            >
              Sign out
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
}
