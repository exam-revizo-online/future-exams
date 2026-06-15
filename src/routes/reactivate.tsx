import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth, useClerk } from "@clerk/tanstack-react-start";
import { toast } from "sonner";
import { Loader2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PremiumLoader } from "@/components/revizo/PremiumLoader";
import { useProfile } from "@/hooks/use-profile";
import { ensureClerkSupabaseToken } from "@/integrations/clerk/token-bridge";
import { supabase } from "@/integrations/supabase/client";
import { reactivateMyAccount } from "@/lib/profile.functions";

export const Route = createFileRoute("/reactivate")({
  head: () => ({ meta: [{ title: "Reactivate your Revizo account" }] }),
  component: ReactivatePage,
});

function ReactivatePage() {
  const navigate = useNavigate();
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const clerk = useClerk();
  const { profile, loading, refresh } = useProfile();
  const reactivate = useServerFn(reactivateMyAccount);
  const [busy, setBusy] = useState<"reactivate" | "signout" | null>(null);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) { navigate({ to: "/sign-in" }); return; }
  }, [isLoaded, isSignedIn, navigate]);

  useEffect(() => {
    if (!loading && profile && profile.account_status === "active") {
      navigate({ to: "/dashboard" });
    }
  }, [profile, loading, navigate]);

  if (loading || !profile) {
    return <PremiumLoader variant="full" label="Checking your account…" />;
  }

  const scheduled = profile.deletion_scheduled_at
    ? new Date(profile.deletion_scheduled_at)
    : null;
  const dateStr = scheduled
    ? scheduled.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })
    : "soon";

  const handleReactivate = async () => {
    setBusy("reactivate");
    try {
      await ensureClerkSupabaseToken({ action: "reactivate", getToken, isLoaded: true, isSignedIn: true });
      await reactivate();
      await refresh();
      toast.success("Your Revizo account has been reactivated.");
      navigate({ to: "/dashboard" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not reactivate.");
      setBusy(null);
    }
  };

  const handleSignOut = async () => {
    setBusy("signout");
    try { await clerk.signOut(); } catch (e) { console.warn(e); }
    try { await supabase.auth.signOut(); } catch (e) { console.warn(e); }
    window.location.replace("/");
  };

  if (busy === "reactivate") {
    return <PremiumLoader variant="full" label="Reactivating your Revizo account…" />;
  }
  if (busy === "signout") {
    return <PremiumLoader variant="full" label="Signing you out…" />;
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full glass rounded-3xl p-8 space-y-5 border border-border/60">
        <div className="flex items-start gap-3">
          <ShieldAlert className="h-6 w-6 text-warning shrink-0 mt-0.5" />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Your account is deactivated</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Your Revizo account is currently deactivated and scheduled for permanent deletion on{" "}
              <span className="text-foreground font-medium">{dateStr}</span>.
              You have until then to reactivate it. After that, your account and saved data may be permanently deleted.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Button
            onClick={handleReactivate}
            disabled={busy !== null}
            className="bg-brand-gradient text-primary-foreground border-0 hover:opacity-90 h-11"
          >
            {busy === "reactivate" && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Reactivate account
          </Button>
          <Button
            onClick={handleSignOut}
            disabled={busy !== null}
            variant="outline"
            className="glass border-border/60 h-11"
          >
            Continue deletion / Sign out
          </Button>
        </div>
      </div>
    </div>
  );
}
