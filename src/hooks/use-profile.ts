import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export interface ProfileRow {
  id: string;
  username: string | null;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  qualification: string | null;
  exam_board: string | null;
  year_group: string | null;
  exam_year: number | null;
  subjects: string[];
  reminders_opt_in: boolean;
  onboarding_completed_at: string | null;
}

export function useProfile() {
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { setProfile(null); setLoading(false); return; }
    let cancel = false;
    setLoading(true);
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (cancel) return;
      setProfile((data as ProfileRow | null) ?? null);
      setLoading(false);
    });
    return () => { cancel = true; };
  }, [user?.id, authLoading]);

  const refresh = async () => {
    if (!user) return;
    const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
    setProfile((data as ProfileRow | null) ?? null);
  };

  return { profile, loading: loading || authLoading, refresh };
}
