
-- Storage object RLS policies. All client access goes through server-issued
-- signed URLs (service_role bypasses RLS). These policies default-deny direct
-- client access to private buckets, and allow public SELECT on the avatars
-- bucket only (avatars is a public bucket).

-- Avatars: public read; writes only via server (service_role).
DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects;
CREATE POLICY "avatars_public_read"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'avatars');

-- Predicted papers: no direct client access. Access only through server
-- functions that verify purchase ownership and issue signed URLs.
DROP POLICY IF EXISTS "predicted_papers_no_client_access" ON storage.objects;
CREATE POLICY "predicted_papers_no_client_access"
  ON storage.objects FOR ALL
  TO anon, authenticated
  USING (bucket_id = 'predicted-papers' AND false)
  WITH CHECK (bucket_id = 'predicted-papers' AND false);

-- Chat images: no direct client access. Access only through server functions
-- that verify chat membership and issue signed URLs.
DROP POLICY IF EXISTS "chat_images_no_client_access" ON storage.objects;
CREATE POLICY "chat_images_no_client_access"
  ON storage.objects FOR ALL
  TO anon, authenticated
  USING (bucket_id = 'chat-images' AND false)
  WITH CHECK (bucket_id = 'chat-images' AND false);
