import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";
import { openCookiePreferences } from "./CookieBanner";
import { ProtectedLink } from "@/components/revizo/ProtectedLink";

export function Footer() {
  return (
    <footer className="relative border-t border-border/60 mt-20">
      <div className="mx-auto max-w-7xl px-6 py-12 grid md:grid-cols-4 gap-8">
        <div className="md:col-span-1">
          <Logo size={32} withWordmark />
          <p className="mt-3 text-sm text-muted-foreground max-w-xs">
            Know exactly what to revise next. Built for UK students in early beta.
          </p>
          <a
            href="https://builtbyindies.com/products/revizo?utm_source=badge&utm_medium=embed&utm_campaign=live"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-block opacity-90 hover:opacity-100 transition-opacity"
          >
            <img
              src="https://builtbyindies.com/badge/f236bb83-0a1a-45ca-81bb-e8aa917cca28.svg?theme=dark"
              alt="BuiltByIndies"
              height={60}
              style={{ height: 60, width: "auto" }}
              loading="lazy"
            />
          </a>
        </div>
        <div>
          <div className="text-sm font-semibold mb-3">Product</div>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><ProtectedLink to="/dashboard" className="hover:text-foreground">Dashboard</ProtectedLink></li>
            <li><Link to="/past-papers" className="hover:text-foreground">Past Papers</Link></li>
            <li><ProtectedLink to="/flashcards" className="hover:text-foreground">Flashcards</ProtectedLink></li>
            <li><ProtectedLink to="/revision-tracker" className="hover:text-foreground">Revision Tracker</ProtectedLink></li>
            <li><ProtectedLink to="/exam-progress" className="hover:text-foreground">Exam Progress</ProtectedLink></li>
            <li><ProtectedLink to="/predicted" className="hover:text-foreground">Practice Papers</ProtectedLink></li>
            <li><Link to="/bundles" className="hover:text-foreground">Bundles</Link></li>
            <li><Link to="/pass" className="hover:text-foreground">Basic & Premium</Link></li>
            <li><Link to="/tutors" className="hover:text-foreground">Tutors</Link></li>

          </ul>
        </div>
        <div>
          <div className="text-sm font-semibold mb-3">Company</div>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/about" className="hover:text-foreground transition-colors">About</Link></li>
            <li><Link to="/updates" className="hover:text-foreground transition-colors">Updates</Link></li>
            <li><Link to="/support" className="hover:text-foreground transition-colors">Support</Link></li>
            <li><a href="mailto:kadominique11@gmail.com" className="hover:text-foreground transition-colors">Contact</a></li>
            <li><Link to="/sign-in" className="hover:text-foreground transition-colors">Sign in</Link></li>
            <li><Link to="/sign-up" className="hover:text-foreground transition-colors">Create account</Link></li>
          </ul>
        </div>
        <div>
          <div className="text-sm font-semibold mb-3">Trust</div>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/security" className="hover:text-foreground transition-colors">Security & data</Link></li>
            <li><Link to="/privacy-policy" className="hover:text-foreground transition-colors">Privacy policy</Link></li>
            <li>
              <button
                type="button"
                onClick={openCookiePreferences}
                className="hover:text-foreground transition-colors text-left"
              >
                Cookie settings
              </button>
            </li>
          </ul>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-6 pb-6 text-[11px] text-muted-foreground leading-relaxed">
        Revizo is an independent revision platform and is not affiliated with, endorsed by, or sponsored by
        AQA, Pearson Edexcel, OCR, WJEC, Eduqas, Pearson BTEC or any exam board. Exam board names are used
        solely to indicate the syllabus our content is aligned to. Practice papers are Revizo-created
        resources written for revision practice only and are non-refundable once unlocked.
      </div>

      <div className="border-t border-border/60 py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Revizo. All times in UK/London timezone.
      </div>
    </footer>
  );
}
