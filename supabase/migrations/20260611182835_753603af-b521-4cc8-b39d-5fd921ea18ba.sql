DROP POLICY IF EXISTS "Users can read own preferences" ON public.email_preferences;
DROP POLICY IF EXISTS "Users can update own preferences" ON public.email_preferences;
REVOKE ALL ON public.email_preferences FROM anon;
REVOKE ALL ON public.email_preferences FROM authenticated;
GRANT ALL ON public.email_preferences TO service_role;