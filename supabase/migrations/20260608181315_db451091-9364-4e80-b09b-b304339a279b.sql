
-- 1. Point bundles at real Stripe price lookup keys
UPDATE public.bundles SET stripe_price_id = 'bundle_gcse_maths_onetime' WHERE slug = 'gcse-maths';
UPDATE public.bundles SET stripe_price_id = 'bundle_gcse_science_onetime' WHERE slug = 'gcse-science';
UPDATE public.bundles SET stripe_price_id = 'bundle_gcse_english_onetime' WHERE slug = 'gcse-english';
UPDATE public.bundles SET stripe_price_id = 'bundle_full_gcse_pack_onetime' WHERE slug = 'full-gcse-pack';

-- 2. Bundle items
CREATE TABLE IF NOT EXISTS public.bundle_items (
  id uuid primary key default gen_random_uuid(),
  bundle_id uuid not null references public.bundles(id) on delete cascade,
  slug text not null,
  kind text not null check (kind in ('paper','mark_scheme','checklist','model_answers','extra','timetable')),
  title text not null,
  subject text,
  exam_board text,
  paper_label text,
  notes text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (bundle_id, slug)
);

GRANT SELECT ON public.bundle_items TO anon, authenticated;
GRANT ALL ON public.bundle_items TO service_role;

ALTER TABLE public.bundle_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read bundle_items"
  ON public.bundle_items FOR SELECT USING (true);

CREATE INDEX IF NOT EXISTS idx_bundle_items_bundle ON public.bundle_items(bundle_id, sort_order);

-- 3. Seed bundle items
-- GCSE Maths Bundle
INSERT INTO public.bundle_items (bundle_id, slug, kind, title, subject, exam_board, paper_label, notes, sort_order)
SELECT b.id, v.slug, v.kind, v.title, v.subject, v.exam_board, v.paper_label, v.notes, v.sort_order
FROM public.bundles b
CROSS JOIN (VALUES
  ('paper1','paper','Predicted Paper 1 (Non-Calculator)','Mathematics','AQA','GCSE Mathematics — Predicted Paper 1 (Non-Calculator)','Higher tier, 80 marks, 90 minutes. Mix of number, algebra, ratio, geometry and probability. Non-calculator.',1),
  ('paper2','paper','Predicted Paper 2 (Calculator)','Mathematics','AQA','GCSE Mathematics — Predicted Paper 2 (Calculator)','Higher tier, 80 marks, 90 minutes. Calculator allowed. Heavier on statistics, geometry, trigonometry, ratio.',2),
  ('paper3','paper','Predicted Paper 3 (Calculator)','Mathematics','AQA','GCSE Mathematics — Predicted Paper 3 (Calculator)','Higher tier, 80 marks, 90 minutes. Calculator allowed. Problem-solving heavy, longer multi-step questions.',3),
  ('markschemes','mark_scheme','Mark Schemes — All Three Papers','Mathematics','AQA','GCSE Mathematics — Mark Schemes for Papers 1–3','Worked mark scheme for all three predicted papers. Method marks, accuracy marks, alternative methods.',4),
  ('checklist','checklist','Full GCSE Maths Topic Checklist','Mathematics','AQA','GCSE Mathematics — Topic Checklist','Complete higher-tier topic checklist with confidence ratings and revision priority tags.',5)
) AS v(slug, kind, title, subject, exam_board, paper_label, notes, sort_order)
WHERE b.slug = 'gcse-maths'
ON CONFLICT (bundle_id, slug) DO NOTHING;

-- GCSE Science Bundle
INSERT INTO public.bundle_items (bundle_id, slug, kind, title, subject, exam_board, paper_label, notes, sort_order)
SELECT b.id, v.slug, v.kind, v.title, v.subject, v.exam_board, v.paper_label, v.notes, v.sort_order
FROM public.bundles b
CROSS JOIN (VALUES
  ('biology','paper','Biology Predicted Paper','Biology','AQA','GCSE Biology — Predicted Paper 1','Higher tier, 100 marks, 105 minutes. Cell biology, transport, infection, bioenergetics. Include diagrams and data questions.',1),
  ('chemistry','paper','Chemistry Predicted Paper','Chemistry','AQA','GCSE Chemistry — Predicted Paper 1','Higher tier, 100 marks, 105 minutes. Atomic structure, bonding, quantitative chemistry, energy changes. Include equations.',2),
  ('physics','paper','Physics Predicted Paper','Physics','AQA','GCSE Physics — Predicted Paper 1','Higher tier, 100 marks, 105 minutes. Energy, electricity, particle model, atomic structure. Include calculations and graphs.',3),
  ('markschemes','mark_scheme','Mark Schemes — All Three Sciences','Combined Science','AQA','GCSE Science — Mark Schemes (Biology, Chemistry, Physics)','Worked mark scheme covering all three science predicted papers.',4),
  ('practicals','checklist','Required Practical Checklist','Combined Science','AQA','GCSE Science — Required Practical Checklist','Complete list of required practicals for Biology, Chemistry and Physics with key apparatus, method steps and exam-style application questions.',5)
) AS v(slug, kind, title, subject, exam_board, paper_label, notes, sort_order)
WHERE b.slug = 'gcse-science'
ON CONFLICT (bundle_id, slug) DO NOTHING;

-- GCSE English Bundle
INSERT INTO public.bundle_items (bundle_id, slug, kind, title, subject, exam_board, paper_label, notes, sort_order)
SELECT b.id, v.slug, v.kind, v.title, v.subject, v.exam_board, v.paper_label, v.notes, v.sort_order
FROM public.bundles b
CROSS JOIN (VALUES
  ('lang_paper','paper','English Language Predicted Paper','English Language','AQA','GCSE English Language — Predicted Paper 1','Paper 1 style: Explorations in Creative Reading and Writing. 80 marks, 105 minutes. Include an unseen literature extract.',1),
  ('lit_pack','paper','English Literature Essay Practice Pack','English Literature','AQA','GCSE English Literature — Essay Practice Pack','Three exam-style essay questions covering Macbeth, An Inspector Calls, and Power & Conflict poetry. Include extracts where relevant.',2),
  ('model_answers','model_answers','Model Answers','English Literature','AQA','GCSE English — Model Answers','Grade-9 model answers for the essay practice pack and Paper 1 writing tasks, with examiner-style commentary.',3),
  ('mark_scheme_guide','mark_scheme','Mark Scheme Guide','English','AQA','GCSE English — Mark Scheme Guide','AO1–AO5 mark scheme guide for English Language and AO1–AO4 for Literature, with band descriptors and worked examples.',4)
) AS v(slug, kind, title, subject, exam_board, paper_label, notes, sort_order)
WHERE b.slug = 'gcse-english'
ON CONFLICT (bundle_id, slug) DO NOTHING;

-- Full GCSE Exam Pack (includes everything above + extras)
INSERT INTO public.bundle_items (bundle_id, slug, kind, title, subject, exam_board, paper_label, notes, sort_order)
SELECT b.id, v.slug, v.kind, v.title, v.subject, v.exam_board, v.paper_label, v.notes, v.sort_order
FROM public.bundles b
CROSS JOIN (VALUES
  ('maths_p1','paper','Maths Predicted Paper 1','Mathematics','AQA','GCSE Mathematics — Predicted Paper 1 (Non-Calculator)','Higher tier, 80 marks, 90 minutes. Non-calculator.',1),
  ('maths_p2','paper','Maths Predicted Paper 2','Mathematics','AQA','GCSE Mathematics — Predicted Paper 2 (Calculator)','Higher tier, 80 marks, 90 minutes. Calculator.',2),
  ('maths_p3','paper','Maths Predicted Paper 3','Mathematics','AQA','GCSE Mathematics — Predicted Paper 3 (Calculator)','Higher tier, 80 marks, 90 minutes. Calculator. Problem-solving heavy.',3),
  ('maths_ms','mark_scheme','Maths Mark Schemes','Mathematics','AQA','GCSE Mathematics — Mark Schemes for Papers 1–3','Worked mark scheme for all three Maths papers.',4),
  ('biology','paper','Biology Predicted Paper','Biology','AQA','GCSE Biology — Predicted Paper 1','Higher tier, 100 marks, 105 minutes.',5),
  ('chemistry','paper','Chemistry Predicted Paper','Chemistry','AQA','GCSE Chemistry — Predicted Paper 1','Higher tier, 100 marks, 105 minutes.',6),
  ('physics','paper','Physics Predicted Paper','Physics','AQA','GCSE Physics — Predicted Paper 1','Higher tier, 100 marks, 105 minutes.',7),
  ('science_ms','mark_scheme','Science Mark Schemes','Combined Science','AQA','GCSE Science — Mark Schemes','Worked mark scheme covering all three science predicted papers.',8),
  ('practicals','checklist','Required Practical Checklist','Combined Science','AQA','GCSE Science — Required Practical Checklist','Required practicals for Biology, Chemistry and Physics.',9),
  ('eng_lang','paper','English Language Predicted Paper','English Language','AQA','GCSE English Language — Predicted Paper 1','Paper 1 style. 80 marks, 105 minutes.',10),
  ('eng_lit','paper','English Literature Essay Practice Pack','English Literature','AQA','GCSE English Literature — Essay Practice Pack','Three exam-style essay questions covering Macbeth, An Inspector Calls and Power & Conflict.',11),
  ('eng_model','model_answers','English Model Answers','English Literature','AQA','GCSE English — Model Answers','Grade-9 model answers for English Language and Literature.',12),
  ('timetable','timetable','GCSE Revision Timetable Template','All Subjects',NULL,'GCSE Revision Timetable Template','A 6-week customisable revision timetable template covering Maths, Sciences and English, with daily slots, topic focus and break suggestions.',13),
  ('topic_checklist','checklist','GCSE Exam Topic Checklist','All Subjects',NULL,'GCSE Exam Topic Checklist — All Subjects','A master topic checklist covering every subject in the Full GCSE Exam Pack with confidence ratings and revision priority.',14),
  ('priority_access','extra','Priority Access — New Predicted Papers','All Subjects',NULL,'Revizo Priority Access','You will be emailed as soon as new predicted papers, mark schemes or revision tools are released — before they go on general sale.',15)
) AS v(slug, kind, title, subject, exam_board, paper_label, notes, sort_order)
WHERE b.slug = 'full-gcse-pack'
ON CONFLICT (bundle_id, slug) DO NOTHING;
