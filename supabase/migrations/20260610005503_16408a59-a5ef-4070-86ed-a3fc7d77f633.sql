ALTER TABLE public.email_preferences
  ADD COLUMN IF NOT EXISTS app_emails_enabled BOOLEAN NOT NULL DEFAULT TRUE;