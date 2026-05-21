import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { SupportWidget } from "@/components/revizo/SupportWidget";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — Revizo" },
      { name: "description", content: "Simple Revizo pricing: free forever core plus premium upgrades." },
    ],
  }),
  component: PricingPage,
});

const tiers = [
  { name: "Free", price: "£0", desc: "Everything most students need.", features: ["Live exam countdowns", "Search official past papers", "YouTube tutors hub", "Daily study planner"], cta: "Get started", to: "/sign-up" as const, highlight: false },
  { name: "Plus", price: "£4.99/mo", desc: "Power up your revision.", features: ["Everything in Free", "Advanced analytics", "Unlimited subjects", "Priority support", "Predicted paper discounts"], cta: "Upgrade", to: "/sign-up" as const, highlight: true },
  { name: "School", price: "Custom", desc: "For sixth forms and colleges.", features: ["Admin dashboard", "Bulk seats", "Branding options", "Custom integrations"], cta: "Contact us", to: "/sign-up" as const, highlight: false },
];

function PricingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="pt-28 pb-20 mx-auto max-w-6xl px-4 md:px-6">
        <div className="text-center max-w-2xl mx-auto">
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight">Simple, student-friendly pricing</h1>
          <p className="mt-3 text-muted-foreground">Start free. Upgrade only when you need more.</p>
        </div>
        <div className="mt-10 grid md:grid-cols-3 gap-4">
          {tiers.map((t) => (
            <div key={t.name} className={`glass rounded-3xl p-6 flex flex-col ${t.highlight ? "ring-2 ring-primary glow-blue" : ""}`}>
              <div className="text-sm text-muted-foreground">{t.name}</div>
              <div className="mt-1 text-3xl font-semibold">{t.price}</div>
              <p className="text-sm text-muted-foreground mt-1">{t.desc}</p>
              <ul className="mt-5 space-y-2 text-sm flex-1">
                {t.features.map((f) => (
                  <li key={f} className="flex items-start gap-2"><Check className="h-4 w-4 text-success mt-0.5 shrink-0" /> {f}</li>
                ))}
              </ul>
              <Button asChild className={`mt-6 ${t.highlight ? "bg-brand-gradient border-0" : ""}`} variant={t.highlight ? "default" : "outline"}>
                <Link to={t.to}>{t.cta}</Link>
              </Button>
            </div>
          ))}
        </div>
      </main>
      <Footer />
      <SupportWidget />
    </div>
  );
}
