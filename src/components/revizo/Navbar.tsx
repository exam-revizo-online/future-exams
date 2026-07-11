import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Menu, X, LogOut, ChevronDown, User as UserIcon, Settings as SettingsIcon,
  FileText, BookOpen, Calendar, GraduationCap, Layers, Package,
  BarChart3, LineChart, Target, Search,
} from "lucide-react";
import { Logo } from "./Logo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { ResultsDayCountdown, ResultsDayCompact } from "./ResultsDayCountdown";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { useClerk } from "@clerk/tanstack-react-start";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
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

type NavItem = { label: string; to: string; icon: React.ComponentType<{ className?: string }>; desc?: string };

const STUDY: NavItem[] = [
  { label: "Past Papers", to: "/past-papers", icon: FileText, desc: "Real exam papers and mark schemes" },
  { label: "Flashcards", to: "/flashcards", icon: BookOpen, desc: "Quick recall practice" },
  { label: "Timetable", to: "/timetable", icon: Calendar, desc: "Your exam schedule" },
  { label: "Tutors", to: "/tutors", icon: GraduationCap, desc: "Find a tutor" },
];
const SHOP: NavItem[] = [
  { label: "Predicted Papers", to: "/predicted", icon: Layers, desc: "AI-crafted predicted papers" },
  { label: "Bundles", to: "/bundles", icon: Package, desc: "Subject bundle deals" },
];
const PROGRESS: NavItem[] = [
  { label: "Grade Boundaries", to: "/grade-boundaries", icon: BarChart3, desc: "Latest grade boundaries" },
  { label: "Revision Tracker", to: "/revision-tracker", icon: LineChart, desc: "Track your study streaks" },
  { label: "Exam Progress", to: "/exam-progress", icon: Target, desc: "See where you stand" },
];

function HoverDropdown({
  label, items, isActiveSection,
}: { label: string; items: NavItem[]; isActiveSection: boolean }) {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelClose = () => { if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; } };
  const scheduleClose = () => { cancelClose(); closeTimer.current = setTimeout(() => setOpen(false), 120); };

  return (
    <div
      className="relative"
      onMouseEnter={() => { cancelClose(); setOpen(true); }}
      onMouseLeave={scheduleClose}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-sm whitespace-nowrap transition-all duration-200 ${
          isActiveSection
            ? "text-foreground bg-white/[0.06] shadow-[inset_0_0_0_1px_oklch(1_0_0_/_0.08)]"
            : "text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"
        }`}
      >
        {label}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      <div
        className={`absolute left-0 top-full pt-3 z-50 transition-all duration-200 ${
          open ? "opacity-100 translate-y-0 scale-100 pointer-events-auto" : "opacity-0 -translate-y-1 scale-[0.98] pointer-events-none"
        }`}
        style={{ minWidth: 300 }}
      >
        <div className="glass-strong rounded-2xl border border-white/15 shadow-[0_20px_60px_-15px_oklch(0.5_0.27_295/0.6)] p-2 backdrop-blur-2xl">
          {items.map((it) => {
            const Icon = it.icon;
            return (
              <Link
                key={`${it.label}-${it.to}`}
                to={it.to}
                onClick={() => setOpen(false)}
                className="group flex items-start gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-150 hover:bg-white/[0.06] hover:translate-x-0.5"
              >
                <span className="mt-0.5 h-8 w-8 rounded-lg bg-white/[0.06] flex items-center justify-center text-primary group-hover:bg-primary/15 transition-colors">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block font-medium text-foreground">{it.label}</span>
                  {it.desc && <span className="block text-xs text-muted-foreground">{it.desc}</span>}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function HeaderSearch({ className = "", onSearch }: { className?: string; onSearch?: () => void }) {
  const navigate = useNavigate();
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = value.trim();
    if (!q) return;
    navigate({ to: "/past-papers", search: { q } });
    setValue("");
    inputRef.current?.blur();
    onSearch?.();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`group relative flex items-center ${className}`}
    >
      <span className="pointer-events-none absolute left-3.5 text-muted-foreground group-focus-within:text-primary transition-colors">
        <Search className="h-4 w-4" />
      </span>
      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        placeholder="Search past papers…"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="h-10 w-full md:w-44 lg:w-56 rounded-full bg-white/[0.04] border border-white/10 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:bg-white/[0.07] focus:border-primary/30 focus:w-56 md:focus:w-64 lg:focus:w-72 transition-all duration-300"
      />
    </form>
  );
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [showSignOut, setShowSignOut] = useState(false);
  const [mobileSection, setMobileSection] = useState<string | null>(null);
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

  const sectionActive = (items: NavItem[]) => items.some((i) => pathname === i.to || pathname.startsWith(i.to + "/"));
  const isDashboardActive = pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const initials = user?.user_metadata?.display_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "U";

  return (
    <header className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <nav
        className={`flex w-full max-w-7xl items-center gap-2 rounded-2xl pl-4 pr-2 transition-all duration-500 ${scrolled ? "glass-strong" : "glass"}`}
        style={{ height: 64 }}
      >
        <Link to="/" className="flex items-center gap-2 shrink-0 mr-2">
          <Logo size={28} withWordmark />
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-1 ml-2">
          <HoverDropdown label="Study" items={STUDY} isActiveSection={sectionActive(STUDY)} />
          <HoverDropdown label="Progress" items={PROGRESS} isActiveSection={sectionActive(PROGRESS)} />
          <HoverDropdown label="Extras" items={SHOP} isActiveSection={sectionActive(SHOP)} />

          {user && (
            <Link
              to="/dashboard"
              className={`px-3.5 py-2 rounded-full text-sm whitespace-nowrap transition-all duration-200 ${
                isDashboardActive
                  ? "text-foreground bg-white/[0.06] shadow-[inset_0_0_0_1px_oklch(1_0_0_/_0.08)]"
                  : "text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"
              }`}
            >
              Dashboard
            </Link>
          )}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <HeaderSearch className="hidden md:flex" />
          <ResultsDayCountdown />
          <ThemeToggle className="hidden md:inline-flex" />
          {user ? (
            <div className="hidden md:block">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="inline-flex items-center gap-2 h-10 pl-1 pr-3 rounded-full glass border border-white/10 hover:bg-white/[0.06] transition-colors"
                    aria-label="Profile menu"
                  >
                    <span className="h-8 w-8 rounded-full bg-brand-gradient text-primary-foreground text-xs font-semibold inline-flex items-center justify-center">
                      {initials}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  sideOffset={10}
                  className="glass-strong border border-white/15 shadow-[0_20px_60px_-15px_oklch(0.5_0.27_295/0.6)] rounded-2xl p-2 backdrop-blur-2xl min-w-[220px]"
                >
                  <DropdownMenuLabel className="text-xs text-muted-foreground font-normal px-2 pt-1">
                    {user.email}
                  </DropdownMenuLabel>
                  <div className="px-2 pt-1 lg:hidden">
                    <ResultsDayCompact />
                  </div>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem asChild className="rounded-lg px-2 py-2 focus:bg-white/[0.06] cursor-pointer">
                    <Link to="/dashboard" className="flex items-center gap-2">
                      <UserIcon className="h-4 w-4" /> Dashboard
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="rounded-lg px-2 py-2 focus:bg-white/[0.06] cursor-pointer">
                    <Link to="/settings" className="flex items-center gap-2">
                      <SettingsIcon className="h-4 w-4" /> Settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem
                    onClick={() => setShowSignOut(true)}
                    className="rounded-lg px-2 py-2 focus:bg-white/[0.06] cursor-pointer text-destructive focus:text-destructive"
                  >
                    <LogOut className="h-4 w-4 mr-2" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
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
        <div className="glass-strong rounded-2xl p-3 max-h-[calc(100vh-7rem)] overflow-y-auto border border-white/15 shadow-[0_20px_60px_-15px_oklch(0.5_0.27_295/0.6)]">
          <div className="px-2 pb-2">
            <HeaderSearch className="md:hidden" onSearch={() => setOpen(false)} />
          </div>
          <div className="px-2 pb-2 lg:hidden">
            <ResultsDayCompact />
          </div>
          {[
            { key: "Study", items: STUDY },
            { key: "Progress", items: PROGRESS },
            { key: "Extras", items: SHOP },
          ].map(({ key, items }) => {

            const isOpen = mobileSection === key;
            return (
              <div key={key} className="mb-1">
                <button
                  onClick={() => setMobileSection(isOpen ? null : key)}
                  className="w-full flex items-center justify-between px-3 py-3 rounded-xl text-base text-foreground hover:bg-white/[0.04]"
                >
                  {key}
                  <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                </button>
                <div className={`overflow-hidden transition-all duration-300 ${isOpen ? "max-h-96" : "max-h-0"}`}>
                  <div className="pl-2 pb-1">
                    {items.map((it) => {
                      const Icon = it.icon;
                      return (
                        <Link
                          key={`${it.label}-${it.to}`}
                          to={it.to}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"
                        >
                          <Icon className="h-4 w-4" /> {it.label}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
          {user && (
            <Link
              to="/dashboard"
              onClick={() => setOpen(false)}
              className="block px-3 py-3 rounded-xl text-base text-foreground hover:bg-white/[0.04]"
            >
              Dashboard
            </Link>
          )}
          <div className="h-px bg-border/60 my-2" />
          {user ? (
            <>
              <Link
                to="/settings"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 px-3 py-3 rounded-xl text-base text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"
              >
                <SettingsIcon className="h-4 w-4" /> Settings
              </Link>
              <button
                onClick={() => { setOpen(false); setShowSignOut(true); }}
                className="w-full flex items-center gap-2 px-3 py-3 rounded-xl text-base text-destructive hover:bg-white/[0.04] text-left"
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/sign-in"
                onClick={() => setOpen(false)}
                className="px-3 py-3 rounded-xl text-base text-muted-foreground hover:text-foreground block"
              >
                Sign in
              </Link>
              <Link
                to="/sign-up"
                onClick={() => setOpen(false)}
                className="mt-2 px-3 py-3 rounded-xl text-base text-center bg-brand-gradient text-primary-foreground font-medium block"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>

      <AlertDialog open={showSignOut} onOpenChange={setShowSignOut}>
        <AlertDialogContent className="glass-strong border border-white/15 shadow-2xl rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">Sign out</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to sign out? Your progress will be saved.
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
