-- Restrict SECURITY DEFINER helpers so signed-in users cannot call them
-- from PostgREST. RLS policies do not reference these, so revoking EXECUTE
-- from authenticated/anon is safe.
REVOKE EXECUTE ON FUNCTION public.has_role(text, app_role) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_chat_banned(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_username_available(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.user_matches_group(uuid, uuid) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.has_role(text, app_role) TO service_role;
GRANT EXECUTE ON FUNCTION public.is_chat_banned(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.is_username_available(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.user_matches_group(uuid, uuid) TO service_role;

-- Owner-scoped write policies for the avatars bucket. Reads are already
-- restricted to owners; the bucket will be flipped to private separately.
DROP POLICY IF EXISTS "avatars_owner_insert" ON storage.objects;
CREATE POLICY "avatars_owner_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND owner = auth.uid());

DROP POLICY IF EXISTS "avatars_owner_update" ON storage.objects;
CREATE POLICY "avatars_owner_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND owner = auth.uid())
  WITH CHECK (bucket_id = 'avatars' AND owner = auth.uid());

DROP POLICY IF EXISTS "avatars_owner_delete" ON storage.objects;
CREATE POLICY "avatars_owner_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND owner = auth.uid());