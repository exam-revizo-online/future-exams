
-- Past papers: enrich schema
ALTER TABLE public.past_papers
  ADD COLUMN IF NOT EXISTS paper_number text,
  ADD COLUMN IF NOT EXISTS mark_scheme_url text,
  ADD COLUMN IF NOT EXISTS examiner_report_url text,
  ADD COLUMN IF NOT EXISTS source_url text;

CREATE INDEX IF NOT EXISTS idx_past_papers_filter
  ON public.past_papers (qualification, exam_board, subject, year);

-- Exam timetables: archive support
ALTER TABLE public.exam_timetables
  ADD COLUMN IF NOT EXISTS archived boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_exam_timetables_archived_date
  ON public.exam_timetables (archived, exam_date);

CREATE OR REPLACE FUNCTION public.auto_archive_past_exams()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.exam_timetables
  SET archived = true
  WHERE archived = false
    AND exam_date < (now() - interval '1 day');
$$;

-- Purchases: enrich for unlock + receipt flow
ALTER TABLE public.purchases
  ADD COLUMN IF NOT EXISTS download_token text UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  ADD COLUMN IF NOT EXISTS paper_label text,
  ADD COLUMN IF NOT EXISTS confirmation_email_sent boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_purchases_user ON public.purchases (user_id, created_at DESC);

DROP TRIGGER IF EXISTS purchases_set_updated_at ON public.purchases;
CREATE TRIGGER purchases_set_updated_at
  BEFORE UPDATE ON public.purchases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Saved items (subjects, qualifications, papers a student bookmarks)
CREATE TABLE IF NOT EXISTS public.saved_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  item_type text NOT NULL CHECK (item_type IN ('subject','qualification','past_paper','exam','tutor')),
  item_key text NOT NULL,
  label text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, item_type, item_key)
);

ALTER TABLE public.saved_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own saved items" ON public.saved_items
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own saved items" ON public.saved_items
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own saved items" ON public.saved_items
  FOR DELETE TO authenticated USING (auth.uid() = user_id);
