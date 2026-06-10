import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Send, ShieldCheck, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/revizo/Navbar";
import {
  getMyAdminStatus,
  sendTestEmail,
} from "@/lib/email/preferences.functions";

export const Route = createFileRoute("/_authenticated/admin/email-tests")({
  head: () => ({ meta: [{ title: "Admin · Email tests — Revizo" }] }),
  component: EmailTestsAdminPage,
});

const TEST_TEMPLATES = [
  { key: "welcome", label: "Welcome email" },
  { key: "purchase_confirmation", label: "Purchase confirmation" },
  { key: "streak_reminder", label: "Streak reminder" },
  { key: "daily_revision", label: "Daily revision" },
  { key: "exam_reminder", label: "Exam reminder" },
  { key: "predicted_paper_promo", label: "Predicted paper promo" },
  { key: "bundle_promo", label: "Bundle promo" },
  { key: "account_deletion", label: "Account deletion" },
  { key: "account_permanently_deleted", label: "Account permanently deleted" },
] as const;

function EmailTestsAdminPage() {
  const fetchAdmin = useServerFn(getMyAdminStatus);
  const testSend = useServerFn(sendTestEmail);
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "ok" | "denied">("loading");
  const [testingKey, setTestingKey] = useState<string | null>(null);

  useEffect(() => {
    fetchAdmin()
      .then((r) => setStatus(r?.isAdmin ? "ok" : "denied"))
      .catch(() => setStatus("denied"));
  }, [fetchAdmin]);

  const handleTest = async (key: (typeof TEST_TEMPLATES)[number]["key"]) => {
    setTestingKey(key);
    try {
      const res = await testSend({ data: { templateName: key } });
      if (res.ok) toast.success(`Test sent to ${res.sentTo}`);
      else toast.error(`Could not send: ${res.reason ?? "unknown"}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Test send failed");
    } finally {
      setTestingKey(null);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container max-w-3xl pt-28 pb-20">
        <Button
          variant="ghost"
          size="sm"
          className="mb-4"
          onClick={() => navigate({ to: "/dashboard" })}
        >
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to dashboard
        </Button>

        <div className="rounded-2xl border border-white/10 bg-card/40 backdrop-blur-xl p-6 relative overflow-hidden">
          <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary/15 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-accent/15 blur-3xl" aria-hidden />

          <div className="relative">
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <h1 className="text-lg font-semibold">Admin · Email tests</h1>
            </div>
            <p className="text-xs text-muted-foreground max-w-prose mb-6">
              Sends each Revizo app email template to your own inbox so you can
              verify delivery and design across Gmail, Outlook, Yahoo, iCloud
              and mobile clients. Test sends bypass frequency caps and appear
              in <code>email_send_log</code>.
            </p>

            {status === "loading" && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Checking permissions…
              </div>
            )}

            {status === "denied" && (
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
                <p className="font-medium text-destructive mb-1">Admins only</p>
                <p className="text-muted-foreground text-xs">
                  This area is restricted to Revizo admins. If you think this
                  is wrong,{" "}
                  <Link to="/dashboard" className="underline">
                    return to your dashboard
                  </Link>
                  .
                </p>
              </div>
            )}

            {status === "ok" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {TEST_TEMPLATES.map((t) => (
                  <Button
                    key={t.key}
                    variant="outline"
                    className="glass border-white/10 justify-start h-10"
                    disabled={testingKey !== null}
                    onClick={() => handleTest(t.key)}
                  >
                    {testingKey === t.key ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4 mr-2" />
                    )}
                    {t.label}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
