import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { CheckCircle2, LifeBuoy, Mail, MessageSquare, Bug, BookOpen, CreditCard, ShieldCheck, FileText } from "lucide-react";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { FAQ } from "@/components/revizo/FAQ";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { escalateSupportTicket } from "@/lib/support-tickets.functions";

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [
      { title: "Support · Revizo, we aim to reply in 1 to 5 hours" },
      { name: "description", content: "Get help with your Revizo account, subscriptions, practice papers, past papers or a technical issue. Real replies from a real person, usually within 1 to 5 hours." },
      { property: "og:title", content: "Atlas Support" },
      { property: "og:description", content: "Contact Atlas Support, browse the FAQ, or report a bug. Replies typically within 1 to 5 hours." },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/support" }],
  }),
  component: SupportPage,
});

const schema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(120),
  email: z.string().trim().email("Please enter a valid email").max(255),
  subject: z.string().trim().min(3, "Add a short subject").max(200),
  message: z.string().trim().min(10, "Please give us a little more detail").max(4000),
});

const CATEGORIES = [
  { id: "contact", label: "Contact Support", desc: "General help from a real person, replies within 1 to 5 hours.", icon: MessageSquare, href: "#contact" },
  { id: "faq", label: "Frequently Asked Questions", desc: "Quick answers to the things students ask most.", icon: BookOpen, href: "#faq" },
  { id: "bug", label: "Report a Bug", desc: "Found something broken? Tell us what happened.", icon: Bug, href: "#contact" },
  { id: "request", label: "Request a Subject or Exam Board", desc: "Missing your subject or board? Let us know and we'll prioritise it.", icon: LifeBuoy, href: "#contact" },
  { id: "billing", label: "Billing & Refunds", desc: "Purchases, receipts, and our refund approach for digital products.", icon: CreditCard, href: "#contact" },
  { id: "privacy", label: "Privacy Policy", desc: "How we handle your data and keep it safe.", icon: ShieldCheck, href: "/privacy-policy" },
  { id: "terms", label: "Terms of Service", desc: "The rules of the road for using Revizo.", icon: FileText, href: "/security" },
];

function SupportPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ ticketId: string } | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please check the form");
      return;
    }
    setSubmitting(true);
    try {
      const summary = `Subject: ${parsed.data.subject}\n\nFrom: ${parsed.data.name} <${parsed.data.email}>\n\n${parsed.data.message}`;
      const res = await escalateSupportTicket({
        data: {
          category: "other",
          summary,
          userEmail: parsed.data.email,
          pageUrl: typeof window !== "undefined" ? window.location.href : null,
          userAgent: typeof navigator !== "undefined" ? navigator.userAgent : null,
        },
      });
      if (res.ok && res.ticketId) {
        setSuccess({ ticketId: res.ticketId });
        setForm({ name: "", email: "", subject: "", message: "" });
      } else {
        toast.error("We couldn't submit that. Please try again.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="pt-32 pb-24 mx-auto max-w-5xl px-6">
        <div className="text-center">
          <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Atlas Support</div>
          <h1 className="mt-3 text-4xl md:text-5xl font-semibold tracking-tight">
            We're here to help
          </h1>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
            Real replies from a real person. We aim to respond within{" "}
            <span className="text-foreground font-medium">1 to 5 hours</span>.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Revizo is in early beta, so for now we're using a personal inbox at{" "}
            <a href="mailto:kadominique11@gmail.com" className="text-foreground underline underline-offset-4">
              kadominique11@gmail.com
            </a>{" "}
            — a real person (usually the owner) will reply. A proper support address is coming soon.
          </p>
        </div>

        {/* Section grid */}
        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {CATEGORIES.map((c) => {
            const Icon = c.icon;
            const inner = (
              <div className="glass rounded-2xl p-5 h-full hover:bg-white/[0.04] transition-colors">
                <Icon className="h-5 w-5 text-neon-blue" />
                <div className="mt-3 font-medium">{c.label}</div>
                <div className="mt-1 text-sm text-muted-foreground">{c.desc}</div>
              </div>
            );
            return c.href.startsWith("/") ? (
              <Link key={c.id} to={c.href} className="block">{inner}</Link>
            ) : (
              <a key={c.id} href={c.href} className="block">{inner}</a>
            );
          })}
        </div>

        {/* Sign-in help notice */}
        <div className="mt-8 glass rounded-2xl p-5 text-sm text-muted-foreground">
          <strong className="text-foreground">Can't sign in?</strong>{" "}
          Please use the password reset or verification options on the sign-in page,
          those emails are handled by our authentication provider, not this form.
          <div className="mt-3">
            <Link to="/sign-in" className="text-foreground underline underline-offset-4">Go to sign in</Link>
          </div>
        </div>

        {/* Contact form */}
        <section id="contact" className="mt-16 scroll-mt-32">
          <div className="text-center mb-6">
            <h2 className="text-3xl font-semibold tracking-tight">Contact Support</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Fill this in and we'll email you back at the address you provide.
            </p>
          </div>

          {success ? (
            <div className="glass rounded-2xl p-8 text-center max-w-2xl mx-auto">
              <CheckCircle2 className="h-12 w-12 text-emerald-400 mx-auto" />
              <h3 className="mt-4 text-2xl font-semibold">Thanks, your request has been received</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Ticket number: <span className="text-foreground font-medium">{success.ticketId}</span>
              </p>
              <p className="mt-3 text-sm text-muted-foreground">
                We'll review it and get back to you shortly, usually within 1 to 5 hours.
                A confirmation email is on its way.
              </p>
              <Button className="mt-6" variant="ghost" onClick={() => setSuccess(null)}>
                Send another request
              </Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="glass rounded-2xl p-6 md:p-8 max-w-2xl mx-auto space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name" required maxLength={120}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Alex Student"
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email" type="email" required maxLength={255}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject" required maxLength={200}
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Short summary of your issue"
                />
              </div>
              <div>
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message" required rows={6} maxLength={4000}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell us what's going on, include any ticket numbers or screenshots you have."
                />
              </div>
              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? "Sending..." : "Send message"}
              </Button>
              <p className="text-xs text-muted-foreground text-center">
                By submitting you agree to our{" "}
                <Link to="/privacy-policy" className="underline underline-offset-4">Privacy Policy</Link>.
              </p>
            </form>
          )}
        </section>

        {/* FAQ */}
        <section id="faq" className="mt-8 scroll-mt-32">
          <FAQ />
        </section>

        <div className="text-center mt-8">
          <a
            href="mailto:kadominique11@gmail.com"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <Mail className="h-4 w-4" />
            Prefer email? kadominique11@gmail.com (beta inbox — a real person will reply)
          </a>
        </div>
      </main>
      <Footer />
    </div>
  );
}
