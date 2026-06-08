
DROP POLICY IF EXISTS "Users delete own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users update own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users upload own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users delete own chat images" ON storage.objects;
DROP POLICY IF EXISTS "Users read own chat images" ON storage.objects;
DROP POLICY IF EXISTS "Users upload own chat images" ON storage.objects;

CREATE POLICY "Users upload own avatar" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (auth.jwt() ->> 'sub') = (storage.foldername(name))[1]);
CREATE POLICY "Users update own avatar" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (auth.jwt() ->> 'sub') = (storage.foldername(name))[1]);
CREATE POLICY "Users delete own avatar" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (auth.jwt() ->> 'sub') = (storage.foldername(name))[1]);

CREATE POLICY "Users upload own chat images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'chat-images' AND (auth.jwt() ->> 'sub') = (storage.foldername(name))[1]);
CREATE POLICY "Users read own chat images" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'chat-images' AND (auth.jwt() ->> 'sub') = (storage.foldername(name))[1]);
CREATE POLICY "Users delete own chat images" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'chat-images' AND (auth.jwt() ->> 'sub') = (storage.foldername(name))[1]);
