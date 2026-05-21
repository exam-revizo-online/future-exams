import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="relative border-t border-border/60 mt-20">
      <div className="mx-auto max-w-7xl px-6 py-12 grid md:grid-cols-4 gap-8">
        <div className="md:col-span-2">
          <Logo size={32} withWordmark />
          <p className="mt-3 text-sm text-muted-foreground max-w-xs">
            Your exam season, organised. Built for UK students preparing for GCSEs, A-Levels, BTECs and beyond.
          </p>
        </div>
        <div>
          <div className="text-sm font-semibold mb-3">Product</div>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/dashboard" className="hover:text-foreground">Dashboard</Link></li>
            <li><Link to="/past-papers" className="hover:text-foreground">Past Papers</Link></li>
            <li><Link to="/predicted" className="hover:text-foreground">Predicted Papers</Link></li>
            <li><Link to="/tutors" className="hover:text-foreground">YouTube Tutors</Link></li>
            <li><Link to="/timetable" className="hover:text-foreground">Timetable</Link></li>
          </ul>
        </div>
        <div>
          <div className="text-sm font-semibold mb-3">Company</div>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/pricing" className="hover:text-foreground">Pricing</Link></li>
            <li><Link to="/sign-in" className="hover:text-foreground">Sign in</Link></li>
            <li><Link to="/sign-up" className="hover:text-foreground">Create account</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60 py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Revizo. All times in UK/London timezone.
      </div>
    </footer>
  );
}
