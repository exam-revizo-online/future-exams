
CREATE TABLE IF NOT EXISTS public.email_preferences (
  user_id text PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  marketing_opt_in boolean NOT NULL DEFAULT false,
  streak_reminders boolean NOT NULL DEFAULT true,
  daily_revision_reminders boolean NOT NULL DEFAULT true,
  exam_reminders boolean NOT NULL DEFAULT true,
  predicted_paper_promos boolean NOT NULL DEFAULT false,
  bundle_promos boolean NOT NULL DEFAULT false,
  last_streak_variant smallint NOT NULL DEFAULT -1,
  last_daily_variant smallint NOT NULL DEFAULT -1,
  last_predicted_variant smallint NOT NULL DEFAULT -1,
  last_bundle_variant smallint NOT NULL DEFAULT -1,
  last_streak_sent_at timestamptz,
  last_daily_sent_at timestamptz,
  last_exam_reminder_sent_at timestamptz,
  last_predicted_promo_sent_at timestamptz,
  last_bundle_promo_sent_at timestamptz,
  welcome_sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.email_preferences TO authenticated;
GRANT ALL ON public.email_preferences TO service_role;

ALTER TABLE public.email_preferences ENABLE ROW LEVEL SECURITY;

-- The app uses Clerk auth, so RLS scoped by auth.uid() won't match Clerk ids.
-- Reads/writes happen via server functions using the service role, so we leave
-- only a permissive service_role path and a deny-by-default for authenticated.
-- (No anon access.) Service-role bypasses RLS, so no explicit policy is needed
-- for it, but we add a no-op self-read policy so future Supabase-auth callers
-- with matching ids can read their row.
CREATE POLICY "Users can read own preferences"
  ON public.email_preferences FOR SELECT
  TO authenticated
  USING (auth.uid()::text = user_id);

CREATE POLICY "Users can update own preferences"
  ON public.email_preferences FOR UPDATE
  TO authenticated
  USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);

CREATE TRIGGER email_preferences_updated_at
  BEFORE UPDATE ON public.email_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create preferences row when a new profile is inserted
CREATE OR REPLACE FUNCTION public.handle_new_profile_email_prefs()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.email_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_email_prefs ON public.profiles;
CREATE TRIGGER profiles_email_prefs
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_profile_email_prefs();

-- Backfill for existing profiles
INSERT INTO public.email_preferences (user_id)
SELECT id FROM public.profiles
ON CONFLICT (user_id) DO NOTHING;
