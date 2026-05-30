
-- Revoke EXECUTE on SECURITY DEFINER functions from anonymous/public.
-- has_role must remain executable by authenticated since RLS policies call it.
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.auto_archive_past_exams() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_username_available(text) FROM anon, PUBLIC;

-- Storage: allow authenticated users to read objects in the private
-- predicted-papers bucket only when they have a completed purchase
-- whose pdf_path matches the object name.
DROP POLICY IF EXISTS "Owners can read purchased predicted papers" ON storage.objects;
CREATE POLICY "Owners can read purchased predicted papers"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'predicted-papers'
  AND EXISTS (
    SELECT 1 FROM public.purchases p
    WHERE p.user_id = auth.uid()
      AND p.status = 'paid'
      AND p.pdf_path = storage.objects.name
  )
);
