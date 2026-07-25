
REVOKE EXECUTE ON FUNCTION public.has_admin_entitlement(text) FROM anon, authenticated, PUBLIC;

DROP POLICY IF EXISTS "Public read banned_usernames" ON public.banned_usernames;
