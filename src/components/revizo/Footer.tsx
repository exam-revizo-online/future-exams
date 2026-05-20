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
            <li><a href="#dashboard" className="hover:text-foreground">Dashboard</a></li>
            <li><a href="#past-papers" className="hover:text-foreground">Past Papers</a></li>
            <li><a href="#premium" className="hover:text-foreground">Premium Papers</a></li>
            <li><a href="#timetable" className="hover:text-foreground">Timetable</a></li>
          </ul>
        </div>
        <div>
          <div className="text-sm font-semibold mb-3">Company</div>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><a href="#" className="hover:text-foreground">Support</a></li>
            <li><a href="#" className="hover:text-foreground">Privacy</a></li>
            <li><a href="#" className="hover:text-foreground">Terms</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60 py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Revizo. All times in UK/London timezone.
      </div>
    </footer>
  );
}
