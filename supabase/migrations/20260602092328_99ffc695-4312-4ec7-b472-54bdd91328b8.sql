-- Bundles catalog
CREATE TABLE public.bundles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  short_description TEXT NOT NULL,
  long_description TEXT NOT NULL,
  who_for TEXT NOT NULL,
  price_pence INTEGER NOT NULL,
  stripe_price_id TEXT NOT NULL,
  included_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  badge TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.bundles TO anon;
GRANT SELECT ON public.bundles TO authenticated;
GRANT ALL ON public.bundles TO service_role;

ALTER TABLE public.bundles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read bundles" ON public.bundles FOR SELECT USING (true);
CREATE POLICY "Admins write bundles" ON public.bundles FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Link purchases to bundles (optional column; predicted papers leave it NULL)
ALTER TABLE public.purchases ADD COLUMN IF NOT EXISTS bundle_id UUID REFERENCES public.bundles(id);
CREATE INDEX IF NOT EXISTS idx_purchases_bundle_id ON public.purchases(bundle_id);

-- Seed the 4 bundles
INSERT INTO public.bundles (slug, title, short_description, long_description, who_for, price_pence, stripe_price_id, included_items, badge, sort_order)
VALUES
  ('gcse-maths',
   'GCSE Maths Bundle',
   'All three predicted Maths papers plus mark schemes and a topic checklist.',
   'A complete revision pack for GCSE Maths covering Papers 1, 2 and 3 in the style of the major UK exam boards. Each paper is written by experienced Revizo tutors and comes with a full mark scheme so you can self-mark accurately. The topic checklist helps you track every specification point as you revise.',
   'GCSE students sitting Maths this year who want a structured, calm way to practise all three papers under timed conditions.',
   799, 'price_gcse_maths_bundle',
   '["Predicted Paper 1","Predicted Paper 2","Predicted Paper 3","Mark schemes for all papers","Full GCSE Maths topic checklist","Instant PDF download after payment"]'::jsonb,
   NULL, 1),
  ('gcse-science',
   'GCSE Science Bundle',
   'Biology, Chemistry and Physics predicted papers with mark schemes and required practicals.',
   'Three predicted papers (Biology, Chemistry, Physics) written in the style of AQA, Edexcel and OCR. Each paper comes with a full mark scheme and a required practical checklist so you can be confident on practical questions which often appear in the real exam.',
   'GCSE Combined Science and Triple Science students who want one calm, premium pack covering all three sciences.',
   1299, 'price_gcse_science_bundle',
   '["Biology predicted paper","Chemistry predicted paper","Physics predicted paper","Mark schemes for all three","Required practical checklist","Instant PDF download after payment"]'::jsonb,
   NULL, 2),
  ('gcse-english',
   'GCSE English Bundle',
   'English Language predicted paper plus a Literature essay practice pack with model answers.',
   'A focused English revision pack: one predicted English Language paper alongside an English Literature essay practice pack with model answers and a mark scheme guide so you know exactly what examiners want.',
   'GCSE English Language and Literature students who want to practise full written responses with high-quality model answers.',
   999, 'price_gcse_english_bundle',
   '["English Language predicted paper","English Literature essay practice pack","Model answers","Mark scheme guide","Instant PDF download after payment"]'::jsonb,
   NULL, 3),
  ('full-gcse-pack',
   'Full GCSE Exam Pack',
   'The complete revision pack — Maths, Science and English bundles plus revision tools.',
   'Everything in the Maths, Science and English bundles in one calm, premium pack — plus a revision timetable template, an exam topic checklist, and priority access to new predicted papers as we release them. The best value way to revise for GCSEs with Revizo.',
   'GCSE students taking the core subjects (Maths, Science, English) who want one complete revision pack and priority access to new papers.',
   1999, 'price_full_gcse_pack',
   '["Maths bundle (Papers 1, 2 and 3 + mark schemes)","Science bundle (Biology, Chemistry, Physics + practicals)","English bundle (Language paper + Literature pack)","Revision timetable template","Exam topic checklist","Priority access to new predicted papers"]'::jsonb,
   'Best Value', 4);
