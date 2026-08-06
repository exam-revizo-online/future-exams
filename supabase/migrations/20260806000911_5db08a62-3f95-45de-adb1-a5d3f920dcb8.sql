CREATE TABLE IF NOT EXISTS public.paper_jobs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  library_key text NOT NULL UNIQUE,
  spec jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'queued',
  stage integer NOT NULL DEFAULT 0,
  total_stages integer NOT NULL DEFAULT 4,
  draft jsonb NOT NULL DEFAULT '{}'::jsonb,
  pdf_path text,
  error text,
  attempts integer NOT NULL DEFAULT 0,
  claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.paper_jobs TO service_role;
ALTER TABLE public.paper_jobs ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS paper_jobs_status_idx ON public.paper_jobs (status);