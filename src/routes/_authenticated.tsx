import { useEffect, useState } from "react";
import { createFileRoute, Outlet, useNavigate, useLocation } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [state, setState] = useState<"checking" | "ok">("checking");

  useEffect(() => {
    let mounted = true;

    const evaluate = async (session: { user: { id: string } } | null) => {
      if (!session) {
        navigate({ to: "/sign-in" });
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("onboarding_completed_at")
        .eq("id", session.user.id)
        .maybeSingle();
      const onboarded = !!profile?.onboarding_completed_at;
      const onOnboarding = location.pathname.startsWith("/onboarding");
      if (!onboarded && !onOnboarding) {
        navigate({ to: "/onboarding" });
        return;
      }
      if (onboarded && onOnboarding) {
        navigate({ to: "/dashboard" });
        return;
      }
      if (mounted) setState("ok");
    };

    supabase.auth.getSession().then(({ data }) => evaluate(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) navigate({ to: "/" });
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  if (state === "checking") {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading your account…
      </div>
    );
  }
  return <Outlet />;
}
