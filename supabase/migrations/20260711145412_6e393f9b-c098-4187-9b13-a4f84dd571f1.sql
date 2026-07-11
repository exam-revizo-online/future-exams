DROP POLICY IF EXISTS "service role manages study sessions" ON public.study_sessions;

CREATE POLICY "service role manages study sessions"
ON public.study_sessions
AS PERMISSIVE
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);