
-- 1. Remove broad listing policy. Public bucket still allows direct image URLs to load.
DROP POLICY IF EXISTS "Avatar images publicly readable" ON storage.objects;

-- 2. Allow public read on blocked_identities so the availability checker can run as INVOKER.
--    Username + hashed email are not sensitive.
CREATE POLICY "Public read blocked_identities" ON public.blocked_identities FOR SELECT USING (true);

-- 3. Switch is_username_available to SECURITY INVOKER.
CREATE OR REPLACE FUNCTION public.is_username_available(_username text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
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
