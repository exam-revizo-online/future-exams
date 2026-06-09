
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS deletion_scheduled_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS profiles_deletion_scheduled_at_idx
  ON public.profiles (deletion_scheduled_at)
  WHERE deletion_scheduled_at IS NOT NULL;

ALTER TABLE public.email_preferences
  ADD COLUMN IF NOT EXISTS permanent_deletion_email_sent_at TIMESTAMPTZ;
