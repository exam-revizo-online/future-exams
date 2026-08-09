import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useServerFn } from "@tanstack/react-start";
import { getMyProfile } from "@/lib/profile.functions";

export interface ProfileRow {
  id: string;
  username: string | null;
  display_name: string | null;
  bio: string | null;
  qualification: string | null;
  exam_board: string | null;
  year_group: string | null;
  exam_year: number | null;
  subjects: string[];
  reminders_opt_in: boolean;
  target_grades: Record<string, string>;
  priority_access: boolean;
  priority_access_granted_at: string | null;
  onboarding_completed_at: string | null;
  account_status: "active" | "pending_deletion" | "deactivated";
  deletion_requested_at: string | null;
  deletion_scheduled_at: string | null;
  reactivated_at: string | null;
}

export function useProfile() {
  const { user, loading: authLoading } = useAuth();
  const fetchProfile = useServerFn(getMyProfile);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { setProfile(null); setLoading(false); return; }
    let cancel = false;
    setLoading(true);
    fetchProfile().then((data) => {
      if (cancel) return;
      setProfile((data as ProfileRow | null) ?? null);
      setLoading(false);
    }).catch(() => {
      if (cancel) return;
      setProfile(null);
      setLoading(false);
    });
    return () => { cancel = true; };
  }, [user?.id, authLoading, fetchProfile]);

  const refresh = async () => {
    if (!user) return;
    const data = await fetchProfile();
    setProfile((data as ProfileRow | null) ?? null);
  };

  return { profile, loading: loading || authLoading, refresh };
}
