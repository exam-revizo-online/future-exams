
-- Profile fields for onboarding + personalisation
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS username text,
  ADD COLUMN IF NOT EXISTS bio text,
  ADD COLUMN IF NOT EXISTS year_group text,
  ADD COLUMN IF NOT EXISTS subjects text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS exam_year integer,
  ADD COLUMN IF NOT EXISTS reminders_opt_in boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS onboarding jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS onboarding_completed_at timestamptz;

-- Case-insensitive unique username
CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_lower_idx
  ON public.profiles (lower(username))
  WHERE username IS NOT NULL;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_username_format
  CHECK (username IS NULL OR username ~ '^[a-zA-Z0-9_]{3,20}$');

-- Banned usernames (reserved + offensive)
CREATE TABLE IF NOT EXISTS public.banned_usernames (
  username text PRIMARY KEY
);
ALTER TABLE public.banned_usernames ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read banned_usernames" ON public.banned_usernames FOR SELECT USING (true);
CREATE POLICY "Admins write banned_usernames" ON public.banned_usernames FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.banned_usernames (username) VALUES
  ('admin'),('administrator'),('root'),('support'),('staff'),('revizo'),('moderator'),('mod'),
  ('system'),('null'),('undefined'),('owner'),('help'),('api'),('test'),
  ('fuck'),('shit'),('bitch'),('cunt'),('nigger'),('nigga'),('faggot'),('retard'),('whore'),('slut'),('rape'),('pedo'),('nazi')
ON CONFLICT DO NOTHING;

-- Blocked identities (after account deletion / ban)
CREATE TABLE IF NOT EXISTS public.blocked_identities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email_hash text UNIQUE,
  username_lower text UNIQUE,
  reason text NOT NULL DEFAULT 'self_deletion',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.blocked_identities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read blocked_identities" ON public.blocked_identities FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
-- No insert/update policy — only service role (used by server fn) can write.

-- Username availability checker (callable by anon during signup-prep)
CREATE OR REPLACE FUNCTION public.is_username_available(_username text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  u text := lower(trim(_username));
BEGIN
  IF u IS NULL OR length(u) < 3 OR length(u) > 20 OR u !~ '^[a-z0-9_]+$' THEN
    RETURN false;
  END IF;
  IF EXISTS (SELECT 1 FROM public.banned_usernames WHERE lower(username) = u) THEN
    RETURN false;
  END IF;
  IF EXISTS (SELECT 1 FROM public.blocked_identities WHERE username_lower = u) THEN
    RETURN false;
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE lower(username) = u) THEN
    RETURN false;
  END IF;
  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.is_username_available(text) TO anon, authenticated;

-- Avatars storage bucket (public read so <img> works; per-user write)
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars','avatars', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Avatar images publicly readable" ON storage.objects;
CREATE POLICY "Avatar images publicly readable" ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Users upload own avatar" ON storage.objects;
CREATE POLICY "Users upload own avatar" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users update own avatar" ON storage.objects;
CREATE POLICY "Users update own avatar" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users delete own avatar" ON storage.objects;
CREATE POLICY "Users delete own avatar" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
