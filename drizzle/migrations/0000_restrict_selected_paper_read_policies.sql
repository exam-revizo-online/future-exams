DROP POLICY IF EXISTS "Public read predicted_papers" ON public.predicted_papers;
CREATE POLICY "Public read Revizo catalogue" ON public.predicted_papers
FOR SELECT TO anon, authenticated
USING (provider = 'Revizo');

DROP POLICY IF EXISTS "Paper releases are publicly readable" ON public.paper_releases;
REVOKE SELECT ON TABLE public.paper_releases FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.paper_releases TO service_role;

-- Regression guards: never restore blanket reads on either selected table.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('predicted_papers', 'paper_releases')
      AND cmd IN ('SELECT', 'ALL')
      AND qual = 'true'
  ) THEN
    RAISE EXCEPTION 'Selected paper tables still have an unrestricted read policy';
  END IF;
  IF has_table_privilege('anon', 'public.paper_releases', 'SELECT')
     OR has_table_privilege('authenticated', 'public.paper_releases', 'SELECT') THEN
    RAISE EXCEPTION 'Release records remain directly readable';
  END IF;
  IF NOT has_table_privilege('service_role', 'public.paper_releases', 'SELECT') THEN
    RAISE EXCEPTION 'Release services lost read access';
  END IF;
END
$$;