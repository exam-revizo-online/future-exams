import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Menu, X, LogOut, ChevronDown, User as UserIcon, Settings as SettingsIcon,
  FileText, BookOpen, Calendar, GraduationCap, Layers, Package,
  BarChart3, LineChart, Target, Search, LifeBuoy, ShieldCheck,
} from "lucide-react";

import { useAdminStatus } from "@/hooks/useAdminStatus";

function AdminMenuEntry() {
  const { isAdmin } = useAdminStatus();
  if (!isAdmin) return null;
  return (
    <>
      <DropdownMenuSeparator className="bg-white/10" />
      <DropdownMenuItem asChild className="rounded-lg px-2 py-2 focus:bg-white/[0.06] cursor-pointer">
        <Link to="/admin" className="flex items-center gap-2 text-emerald-300">
          <ShieldCheck className="h-4 w-4" /> Admin dashboard
        </Link>
      </DropdownMenuItem>
    </>
  );
}
function MobileAdminEntry({ onNavigate }: { onNavigate: () => void }) {
  const { isAdmin } = useAdminStatus();
  if (!isAdmin) return null;
  return (
    <Link
      to="/admin"
      onClick={onNavigate}
      className="flex items-center gap-2 px-3 py-3 rounded-xl text-base text-emerald-300 hover:bg-white/[0.04]"
    >
      <ShieldCheck className="h-4 w-4" /> Admin dashboard
    </Link>
  );
}

import { Logo } from "./Logo";
import { ProtectedLink } from "./ProtectedLink";

const PROTECTED_PATHS = new Set(["/dashboard","/revision-tracker","/exam-progress","/flashcards","/timetable","/settings","/onboarding","/study-log"]);
const NavLink = ({ to, ...rest }: any) => (PROTECTED_PATHS.has(to) ? <ProtectedLink to={to} {...rest} /> : <Link to={to} {...rest} />);
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { ResultsDayCountdown, ResultsDayCompact } from "./ResultsDayCountdown";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { supabase } from "@/integrations/supabase/client";
import { SUBJECTS } from "@/lib/subjects-data";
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
  { label: "Practice Papers", to: "/predicted", icon: Layers, desc: "Revizo-written practice papers" },
  { label: "Timetable", to: "/timetable", icon: Calendar, desc: "Your exam schedule" },
];
const PROGRESS: NavItem[] = [
  { label: "Revision Tracker", to: "/revision-tracker", icon: LineChart, desc: "Track your study streaks" },
  { label: "Exam Progress", to: "/exam-progress", icon: Target, desc: "See where you stand" },
  { label: "Grade Boundaries", to: "/grade-boundaries", icon: BarChart3, desc: "Latest grade boundaries" },
];
const MORE: NavItem[] = [
  { label: "Basic & Premium", to: "/pass", icon: Layers, desc: "Revizo plans" },
  { label: "Bundles", to: "/bundles", icon: Package, desc: "Subject bundle deals" },
  { label: "Tutors", to: "/tutors", icon: GraduationCap, desc: "Find a tutor" },
  { label: "Support", to: "/support", icon: LifeBuoy, desc: "Get help from a real person" },
];
const SHOP = MORE;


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
      <Button
        type="button"
        variant="ghost"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`relative inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-sm whitespace-nowrap transition-all duration-200 ${
          isActiveSection
            ? "font-semibold text-primary bg-secondary"
            : "font-medium text-muted-foreground hover:text-foreground hover:bg-muted"
        }`}
      >
        {label}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </Button>

      <div
        className={`absolute left-0 top-full pt-3 z-50 transition-all duration-200 ${
          open ? "opacity-100 translate-y-0 scale-100 pointer-events-auto" : "opacity-0 -translate-y-1 scale-[0.98] pointer-events-none"
        }`}
        style={{ minWidth: 300 }}
      >
        <div className="rounded-lg border border-border bg-popover p-2 shadow-sm">
          {items.map((it) => {
            const Icon = it.icon;
            return (
              <NavLink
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
              </NavLink>
            );
          })}
        </div>
      </div>
    </div>
  );
}

type SearchResult = {
  key: string;
  label: string;
  sub?: string;
  to: string;
  search?: Record<string, string>;
  icon: React.ComponentType<{ className?: string }>;
  group: "My subjects" | "Past papers" | "Pages";
};

function useInstantResults(query: string, mySubjects: string[]): SearchResult[] {
  const q = query.trim().toLowerCase();
  const mine = new Set(mySubjects.map((n) => n.toLowerCase()));
  if (!q) {
    return SUBJECTS.filter((s) => mine.has(s.name.toLowerCase())).slice(0, 8).map((s) => ({
      key: `mine:${s.slug}`,
      label: s.name,
      sub: "Your subject · past papers",
      to: "/past-papers",
      search: { q: s.name },
      icon: BookOpen,
      group: "My subjects" as const,
    }));
  }

  const pages: SearchResult[] = [...STUDY, ...PROGRESS, ...SHOP].map((it) => ({
    key: `page:${it.to}`,
    label: it.label,
    sub: it.desc,
    to: it.to,
    icon: it.icon,
    group: "Pages" as const,
  }));

  const subjects: SearchResult[] = SUBJECTS.map((s) => {
    const isMine = mine.has(s.name.toLowerCase());
    return {
      key: `${isMine ? "mine" : "pp"}:${s.slug}`,
      label: isMine ? s.name : `${s.name} past papers`,
      sub: `${s.qualifications.join(" • ")} · ${s.boards.slice(0, 3).join(", ")}`,
      to: "/past-papers",
      search: { q: s.name },
      icon: isMine ? BookOpen : FileText,
      group: isMine ? ("My subjects" as const) : ("Past papers" as const),
    };
  });

  const match = (r: SearchResult) =>
    r.label.toLowerCase().includes(q) || (r.sub?.toLowerCase().includes(q) ?? false);

  const hits = subjects.filter(match);
  const mineHits = hits.filter((r) => r.group === "My subjects").slice(0, 5);
  const paperHits = hits.filter((r) => r.group === "Past papers").slice(0, 6);
  const pageHits = pages.filter(match).slice(0, 5);
  return [...mineHits, ...paperHits, ...pageHits];
}

function HeaderSearch({ className = "", onSearch }: { className?: string; onSearch?: () => void }) {
  const navigate = useNavigate();
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { profile } = useProfile();
  const results = useInstantResults(value, profile?.subjects ?? []);
  const showDropdown = focused && (value.trim().length > 0 || results.length > 0);

  useEffect(() => { setActiveIdx(0); }, [value]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setFocused(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const goTo = (r: SearchResult) => {
    setValue("");
    setFocused(false);
    inputRef.current?.blur();
    onSearch?.();
    navigate({ to: r.to, search: r.search ?? {} });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (results[activeIdx]) { goTo(results[activeIdx]); return; }
    const q = value.trim();
    if (!q) return;
    navigate({ to: "/past-papers", search: { q } });
    setValue("");
    setFocused(false);
    inputRef.current?.blur();
    onSearch?.();
  };

  const handleKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown || results.length === 0) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveIdx((i) => (i + 1) % results.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActiveIdx((i) => (i - 1 + results.length) % results.length); }
    else if (e.key === "Escape") { setFocused(false); inputRef.current?.blur(); }
  };

  let lastGroup: string | null = null;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="rounded-lg border border-input focus-within:ring-1 focus-within:ring-ring">
        <form onSubmit={handleSubmit} className="group relative flex items-center rounded-lg bg-background" role="search">
          <span className="pointer-events-none absolute left-3.5 text-muted-foreground group-focus-within:text-primary transition-colors">
            <Search className="h-4 w-4" />
          </span>
          <input
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            aria-label="Search subjects and papers"
            placeholder="Search subjects, papers…"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={() => setFocused(true)}
            onKeyDown={handleKey}
            aria-autocomplete="list"
            aria-expanded={showDropdown}
            className="h-10 w-full md:w-40 xl:w-56 rounded-lg bg-transparent border-0 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </form>
      </div>



      {showDropdown && (
        <div
          className="absolute left-0 right-0 md:left-auto md:right-0 mt-2 z-50 md:min-w-[340px]"
          role="listbox"
        >
          <div className="glass-strong rounded-2xl border border-white/15 shadow-[0_20px_60px_-15px_oklch(0.5_0.27_295/0.6)] p-2 backdrop-blur-2xl max-h-[70vh] overflow-y-auto">
            {results.length === 0 ? (
              <div className="px-3 py-6 text-center text-sm text-muted-foreground">
                No matches. Press Enter to search past papers for
                <span className="text-foreground"> "{value.trim()}"</span>.
              </div>
            ) : (
              results.map((r, idx) => {
                const Icon = r.icon;
                const showHeader = r.group !== lastGroup;
                lastGroup = r.group;
                const active = idx === activeIdx;
                return (
                  <div key={r.key}>
                    {showHeader && (
                      <div className="px-3 pt-2 pb-1 text-[10px] uppercase tracking-wider text-muted-foreground/70">
                        {r.group}
                      </div>
                    )}
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => goTo(r)}
                      className={`w-full group flex items-start gap-3 px-3 py-2.5 rounded-xl text-sm text-left transition-colors ${
                        active ? "bg-white/[0.08]" : "hover:bg-white/[0.06]"
                      }`}
                      role="option"
                      aria-selected={active}
                    >
                      <span className="mt-0.5 h-8 w-8 rounded-lg bg-white/[0.06] flex items-center justify-center text-primary shrink-0">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-foreground truncate">{r.label}</span>
                        {r.sub && <span className="block text-xs text-muted-foreground truncate">{r.sub}</span>}
                      </span>
                    </button>
                  </div>
                );
              })
            )}
            {results.length > 0 && (
              <div className="mt-1 border-t border-white/10 px-3 py-2 text-[11px] text-muted-foreground flex items-center justify-between">
                <span>↑↓ navigate · ↵ open</span>
                <button
                  type="button"
                  onClick={() => {
                    const q = value.trim();
                    if (!q) return;
                    navigate({ to: "/past-papers", search: { q } });
                    setValue(""); setFocused(false); onSearch?.();
                  }}
                  className="text-primary hover:underline"
                >
                  See all results
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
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
    <header
      className="sticky top-0 z-50 w-full bg-background border-b border-border"
    >
      <nav
        className={`mx-auto flex w-full max-w-7xl items-center gap-2 px-4 sm:px-6 lg:px-8 transition-[height] duration-300 motion-reduce:transition-none h-14 ${
          scrolled ? "md:h-14" : "md:h-16"
        }`}


      >
        <Link to="/" className="flex items-center gap-2 shrink-0 mr-2">
          <Logo size={28} withWordmark />
        </Link>


        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-1 ml-2">
          <HoverDropdown label="Study" items={STUDY} isActiveSection={sectionActive(STUDY)} />
          <HoverDropdown label="Progress" items={PROGRESS} isActiveSection={sectionActive(PROGRESS)} />
          <HoverDropdown label="More" items={MORE} isActiveSection={sectionActive(MORE)} />

          {user && (
            <Link
              to="/dashboard"
              className={`relative px-3.5 py-2 text-sm whitespace-nowrap transition-colors duration-200 ${
                isDashboardActive
                  ? "font-semibold text-foreground rounded-full bg-primary/15 shadow-[inset_0_0_0_1px_oklch(0.65_0.22_255/0.35)] after:absolute after:left-3.5 after:right-3.5 after:-bottom-[11px] after:h-[2px] after:rounded-full after:bg-brand-gradient"
                  : "font-medium text-muted-foreground hover:text-foreground"
              }`}
            >
              Dashboard
            </Link>
          )}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <HeaderSearch className="hidden md:flex mx-3 lg:mx-4" />
          ) : (
            <Button asChild variant="outline" size="sm" className="hidden md:inline-flex mx-3 lg:mx-4">
              <Link to="/past-papers"><FileText className="h-4 w-4" />Past papers</Link>
            </Button>
          )}
          <div className="hidden 2xl:block"><ResultsDayCountdown /></div>

          <ThemeToggle className="hidden md:inline-flex" />
          {user ? (
            <div className="hidden md:block">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="inline-flex items-center gap-2 h-10 pl-1 pr-3 rounded-full border border-border hover:bg-muted transition-colors"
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
                  <DropdownMenuItem asChild className="rounded-lg px-2 py-2 focus:bg-white/[0.06] cursor-pointer">
                    <Link to="/support" className="flex items-center gap-2">
                      <LifeBuoy className="h-4 w-4" /> Support
                    </Link>
                  </DropdownMenuItem>
                  <AdminMenuEntry />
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
                className="hidden md:inline-flex bg-brand-gradient text-primary-foreground border-0 hover:opacity-90 rounded-full px-4"
              >
                <Link to="/sign-up">Start free</Link>
              </Button>
            </>
          )}

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setOpen((v) => !v)}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border hover:bg-muted transition-colors"
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </nav>

      {/* Mobile menu */}
      <div
        className={`md:hidden absolute inset-x-0 top-full origin-top transition-all duration-200 ${
          open ? "opacity-100 translate-y-0 pointer-events-auto" : "opacity-0 -translate-y-1 pointer-events-none"
        }`}
      >
        <div className="bg-background border-b border-border p-3 max-h-[calc(100dvh-4rem)] overflow-y-auto shadow-sm">

          <div className="px-3 py-3">
            {user ? (
              <HeaderSearch className="md:hidden" onSearch={() => setOpen(false)} />
            ) : (
              <Button asChild variant="outline" className="w-full">
                <Link to="/past-papers" onClick={() => setOpen(false)}><FileText className="h-4 w-4" />Past papers</Link>
              </Button>
            )}
          </div>

          <div className="px-2 pb-2 lg:hidden">
            <ResultsDayCompact />
          </div>
          {[
            { key: "Study", items: STUDY },
            { key: "Progress", items: PROGRESS },
            { key: "More", items: MORE },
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
              <MobileAdminEntry onNavigate={() => setOpen(false)} />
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
                Start free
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
