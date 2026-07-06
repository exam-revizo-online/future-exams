
-- 1. Storage: restrict avatars SELECT (listing) to owners. Public URLs still work via CDN.
DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects;
CREATE POLICY "avatars_owner_list" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'avatars' AND owner = auth.uid());

-- 2. Lock down SECURITY DEFINER functions: revoke from PUBLIC, grant per need.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_profile_email_prefs() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.email_queue_wake() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.email_queue_dispatch() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.auto_archive_past_exams() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.delete_email(text, bigint) FROM PUBLIC, anon, authenticated;

-- Helpers used from client / RLS: revoke from PUBLIC, keep authenticated (+ anon where needed).
REVOKE EXECUTE ON FUNCTION public.has_role(text, app_role) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_chat_banned(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.user_matches_group(uuid, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_username_available(text) FROM PUBLIC;

-- Ensure service_role retains full access
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;
GRANT EXECUTE ON FUNCTION public.handle_new_profile_email_prefs() TO service_role;
GRANT EXECUTE ON FUNCTION public.email_queue_wake() TO service_role;
GRANT EXECUTE ON FUNCTION public.email_queue_dispatch() TO service_role;
GRANT EXECUTE ON FUNCTION public.auto_archive_past_exams() TO service_role;
GRANT EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.delete_email(text, bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.has_role(text, app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_chat_banned(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.user_matches_group(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_username_available(text) TO anon, authenticated, service_role;
