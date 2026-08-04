ALTER TABLE public.bundles
  ADD COLUMN IF NOT EXISTS cover_url text,
  ADD COLUMN IF NOT EXISTS visible boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS coming_soon boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS list_price_pence integer,
  ADD COLUMN IF NOT EXISTS sale_ends_at timestamptz;

ALTER TABLE public.bundle_items
  ADD COLUMN IF NOT EXISTS product_key text,
  ADD COLUMN IF NOT EXISTS coming_soon boolean NOT NULL DEFAULT false;

UPDATE public.bundles SET visible = false
WHERE slug IN ('gcse-maths','gcse-science','gcse-english','full-gcse-pack');

INSERT INTO public.bundles (slug, title, short_description, long_description, who_for, price_pence, stripe_price_id, included_items, badge, sort_order, coming_soon, list_price_pence, sale_ends_at)
VALUES
('gcse-core-bundle','GCSE Core Subject Bundle','The essential subjects every GCSE student needs to succeed.','Includes the core GCSE subjects every student sits: Mathematics, English Language, English Literature and Combined Science. Every practice paper comes with a separate, exam-board aligned mark scheme.','Any GCSE student who wants the essentials covered properly before moving on to their option subjects.',1999,'bundle_gcse_core_onetime','["High-quality practice papers","Separate mark schemes","Exam-style questions & marking","Instant download","Lifetime access"]'::jsonb,NULL,1,false,NULL,NULL),
('gcse-science-bundle','GCSE Science Bundle','Everything you need to master GCSE Science.','Biology, Chemistry, Physics and Combined Science (Trilogy) practice papers with full mark schemes and required practical coverage.','Triple and Combined Science students who want realistic, exam-style science practice.',1599,'bundle_gcse_science_pack_onetime','["High-quality practice papers","Separate mark schemes","Required practicals covered","Instant download","Lifetime access"]'::jsonb,NULL,2,false,NULL,NULL),
('gcse-humanities-bundle','GCSE Humanities Bundle','Master the subjects that shape our world and society.','History, Geography, Religious Studies and Sociology practice papers with source questions, essay tasks and full mark schemes.','Students taking humanities options who need essay and source technique practice.',1499,'bundle_gcse_humanities_onetime','["High-quality practice papers","Separate mark schemes","Source & essay questions","Instant download","Lifetime access"]'::jsonb,NULL,3,false,NULL,NULL),
('gcse-languages-bundle','GCSE Languages Bundle','Boost your confidence in modern foreign languages.','French and Spanish practice papers covering reading, writing, listening and speaking, each with a full mark scheme.','MFL students who want structured practice across all four skills.',1299,'bundle_gcse_languages_onetime','["Reading, writing, listening & speaking","Separate mark schemes","Exam-style tasks","Instant download","Lifetime access"]'::jsonb,'Coming soon',4,true,NULL,NULL),
('gcse-business-tech-bundle','GCSE Business & Technology Bundle','Essential practice papers for business and tech success.','Business Studies and Computer Science practice papers with data-response questions, programming tasks and full mark schemes.','Students taking Business Studies and/or Computer Science options.',1299,'bundle_gcse_business_tech_onetime','["High-quality practice papers","Separate mark schemes","Data response & code questions","Instant download","Lifetime access"]'::jsonb,NULL,5,false,NULL,NULL),
('gcse-options-bundle','GCSE Options Bundle','A powerful bundle of popular option subjects.','PE, Business Studies, Computer Science and Sociology practice papers with full mark schemes.','Students who picked the most popular GCSE option subjects.',1499,'bundle_gcse_options_onetime','["High-quality practice papers","Separate mark schemes","Exam-style questions & marking","Instant download","Lifetime access"]'::jsonb,NULL,6,false,NULL,NULL),
('gcse-ultimate-bundle','Ultimate GCSE Bundle','Every paper. Every resource. Every advantage.','The complete GCSE success solution: every practice paper, every mark scheme, bonus revision checklists, formula sheets, quote banks and required practicals, plus every new subject and paper we release at no extra cost.','Every GCSE student who wants absolutely everything in one place, including all future updates.',4999,'bundle_gcse_ultimate_onetime','["Every practice paper for every subject","Every mark scheme","Future paper updates at no extra cost","New subjects added automatically","Bonus revision checklists","Formula sheets for key subjects","Quote banks for English Literature","Required practicals for Science","Topic lists for all subjects"]'::jsonb,'Best Value',7,false,5999,now() + interval '90 days');

INSERT INTO public.bundle_items (bundle_id, slug, kind, title, subject, exam_board, paper_label, product_key, coming_soon, sort_order)
SELECT b.id, v.slug, v.kind, v.title, v.subject, v.exam_board, v.paper_label, v.product_key, v.coming_soon, v.sort_order
FROM (VALUES
 ('gcse-core-bundle','maths','paper','GCSE Mathematics Practice Paper','Mathematics','AQA','GCSE Mathematics Practice Paper (Higher)','predicted_gcse_maths_aqa',false,1),
 ('gcse-core-bundle','maths_ms','mark_scheme','GCSE Mathematics Mark Scheme','Mathematics','AQA','GCSE Mathematics Mark Scheme',NULL,false,2),
 ('gcse-core-bundle','eng_lang','paper','GCSE English Language Practice Paper','English Language','AQA','GCSE English Language Practice Paper','predicted_gcse_english_lang_aqa',false,3),
 ('gcse-core-bundle','eng_lang_ms','mark_scheme','GCSE English Language Mark Scheme','English Language','AQA','GCSE English Language Mark Scheme',NULL,false,4),
 ('gcse-core-bundle','eng_lit','paper','GCSE English Literature Practice Paper','English Literature','AQA','GCSE English Literature Practice Paper',NULL,true,5),
 ('gcse-core-bundle','comb_sci','paper','GCSE Combined Science Practice Paper','Combined Science','AQA','GCSE Combined Science Practice Paper',NULL,true,6),
 ('gcse-science-bundle','biology','paper','GCSE Biology Practice Paper','Biology','AQA','GCSE Biology Practice Paper (Higher)','predicted_gcse_biology_aqa',false,1),
 ('gcse-science-bundle','biology_ms','mark_scheme','GCSE Biology Mark Scheme','Biology','AQA','GCSE Biology Mark Scheme',NULL,false,2),
 ('gcse-science-bundle','chemistry','paper','GCSE Chemistry Practice Paper','Chemistry','OCR','GCSE Chemistry Practice Paper (Higher)','predicted_gcse_chem_ocr',false,3),
 ('gcse-science-bundle','chemistry_ms','mark_scheme','GCSE Chemistry Mark Scheme','Chemistry','OCR','GCSE Chemistry Mark Scheme',NULL,false,4),
 ('gcse-science-bundle','physics','paper','GCSE Physics Practice Paper','Physics','AQA','GCSE Physics Practice Paper (Higher)','predicted_gcse_physics_aqa',false,5),
 ('gcse-science-bundle','physics_ms','mark_scheme','GCSE Physics Mark Scheme','Physics','AQA','GCSE Physics Mark Scheme',NULL,false,6),
 ('gcse-science-bundle','practicals','checklist','Required Practical Checklist','Combined Science','AQA','GCSE Science Required Practical Checklist',NULL,false,7),
 ('gcse-science-bundle','comb_sci','paper','GCSE Combined Science (Trilogy) Practice Paper','Combined Science','AQA','GCSE Combined Science Practice Paper',NULL,true,8),
 ('gcse-humanities-bundle','history','paper','GCSE History Practice Paper','History','AQA','GCSE History Practice Paper','predicted_gcse_history_aqa',false,1),
 ('gcse-humanities-bundle','history_ms','mark_scheme','GCSE History Mark Scheme','History','AQA','GCSE History Mark Scheme',NULL,false,2),
 ('gcse-humanities-bundle','geography','paper','GCSE Geography Practice Paper','Geography','AQA','GCSE Geography Practice Paper','predicted_gcse_geography_aqa',false,3),
 ('gcse-humanities-bundle','geography_ms','mark_scheme','GCSE Geography Mark Scheme','Geography','AQA','GCSE Geography Mark Scheme',NULL,false,4),
 ('gcse-humanities-bundle','rs','paper','GCSE Religious Studies Practice Paper','Religious Studies','AQA','GCSE Religious Studies Practice Paper',NULL,true,5),
 ('gcse-humanities-bundle','sociology','paper','GCSE Sociology Practice Paper','Sociology','AQA','GCSE Sociology Practice Paper',NULL,true,6),
 ('gcse-languages-bundle','french','paper','GCSE French Practice Paper','French','AQA','GCSE French Practice Paper',NULL,true,1),
 ('gcse-languages-bundle','spanish','paper','GCSE Spanish Practice Paper','Spanish','AQA','GCSE Spanish Practice Paper',NULL,true,2),
 ('gcse-business-tech-bundle','cs','paper','GCSE Computer Science Practice Paper','Computer Science','OCR','GCSE Computer Science Practice Paper','predicted_gcse_cs_ocr',false,1),
 ('gcse-business-tech-bundle','cs_ms','mark_scheme','GCSE Computer Science Mark Scheme','Computer Science','OCR','GCSE Computer Science Mark Scheme',NULL,false,2),
 ('gcse-business-tech-bundle','business','paper','GCSE Business Studies Practice Paper','Business Studies','Edexcel','GCSE Business Studies Practice Paper',NULL,true,3),
 ('gcse-options-bundle','cs','paper','GCSE Computer Science Practice Paper','Computer Science','OCR','GCSE Computer Science Practice Paper','predicted_gcse_cs_ocr',false,1),
 ('gcse-options-bundle','cs_ms','mark_scheme','GCSE Computer Science Mark Scheme','Computer Science','OCR','GCSE Computer Science Mark Scheme',NULL,false,2),
 ('gcse-options-bundle','pe','paper','GCSE PE Practice Paper','Physical Education','AQA','GCSE PE Practice Paper',NULL,true,3),
 ('gcse-options-bundle','business','paper','GCSE Business Studies Practice Paper','Business Studies','Edexcel','GCSE Business Studies Practice Paper',NULL,true,4),
 ('gcse-options-bundle','sociology','paper','GCSE Sociology Practice Paper','Sociology','AQA','GCSE Sociology Practice Paper',NULL,true,5),
 ('gcse-ultimate-bundle','maths','paper','GCSE Mathematics Practice Paper','Mathematics','AQA','GCSE Mathematics Practice Paper (Higher)','predicted_gcse_maths_aqa',false,1),
 ('gcse-ultimate-bundle','maths_ms','mark_scheme','GCSE Mathematics Mark Scheme','Mathematics','AQA','GCSE Mathematics Mark Scheme',NULL,false,2),
 ('gcse-ultimate-bundle','eng_lang','paper','GCSE English Language Practice Paper','English Language','AQA','GCSE English Language Practice Paper','predicted_gcse_english_lang_aqa',false,3),
 ('gcse-ultimate-bundle','eng_lang_ms','mark_scheme','GCSE English Language Mark Scheme','English Language','AQA','GCSE English Language Mark Scheme',NULL,false,4),
 ('gcse-ultimate-bundle','biology','paper','GCSE Biology Practice Paper','Biology','AQA','GCSE Biology Practice Paper (Higher)','predicted_gcse_biology_aqa',false,5),
 ('gcse-ultimate-bundle','chemistry','paper','GCSE Chemistry Practice Paper','Chemistry','OCR','GCSE Chemistry Practice Paper (Higher)','predicted_gcse_chem_ocr',false,6),
 ('gcse-ultimate-bundle','physics','paper','GCSE Physics Practice Paper','Physics','AQA','GCSE Physics Practice Paper (Higher)','predicted_gcse_physics_aqa',false,7),
 ('gcse-ultimate-bundle','science_ms','mark_scheme','GCSE Science Mark Schemes','Combined Science','AQA','GCSE Science Mark Schemes',NULL,false,8),
 ('gcse-ultimate-bundle','geography','paper','GCSE Geography Practice Paper','Geography','AQA','GCSE Geography Practice Paper','predicted_gcse_geography_aqa',false,9),
 ('gcse-ultimate-bundle','history','paper','GCSE History Practice Paper','History','AQA','GCSE History Practice Paper','predicted_gcse_history_aqa',false,10),
 ('gcse-ultimate-bundle','cs','paper','GCSE Computer Science Practice Paper','Computer Science','OCR','GCSE Computer Science Practice Paper','predicted_gcse_cs_ocr',false,11),
 ('gcse-ultimate-bundle','humanities_ms','mark_scheme','GCSE Humanities & Computer Science Mark Schemes','All Subjects','AQA','GCSE Humanities Mark Schemes',NULL,false,12),
 ('gcse-ultimate-bundle','checklist','checklist','Bonus Revision Checklists','All Subjects','AQA','GCSE Revision Checklists',NULL,false,13),
 ('gcse-ultimate-bundle','formulae','checklist','Formula Sheets for Key Subjects','All Subjects','AQA','GCSE Formula Sheets',NULL,false,14),
 ('gcse-ultimate-bundle','timetable','timetable','GCSE Revision Timetable Template','All Subjects','AQA','GCSE Revision Timetable Template',NULL,false,15),
 ('gcse-ultimate-bundle','priority_access','extra','Priority Access — All Future Papers & Subjects','All Subjects',NULL,'Priority Access',NULL,false,16),
 ('gcse-ultimate-bundle','eng_lit','paper','GCSE English Literature Practice Paper + Quote Bank','English Literature','AQA','GCSE English Literature Practice Paper',NULL,true,17),
 ('gcse-ultimate-bundle','comb_sci','paper','GCSE Combined Science (Trilogy) Practice Paper','Combined Science','AQA','GCSE Combined Science Practice Paper',NULL,true,18),
 ('gcse-ultimate-bundle','rs','paper','GCSE Religious Studies Practice Paper','Religious Studies','AQA','GCSE Religious Studies Practice Paper',NULL,true,19),
 ('gcse-ultimate-bundle','sociology','paper','GCSE Sociology Practice Paper','Sociology','AQA','GCSE Sociology Practice Paper',NULL,true,20),
 ('gcse-ultimate-bundle','business','paper','GCSE Business Studies Practice Paper','Business Studies','Edexcel','GCSE Business Studies Practice Paper',NULL,true,21),
 ('gcse-ultimate-bundle','pe','paper','GCSE PE Practice Paper','Physical Education','AQA','GCSE PE Practice Paper',NULL,true,22),
 ('gcse-ultimate-bundle','french','paper','GCSE French Practice Paper','French','AQA','GCSE French Practice Paper',NULL,true,23),
 ('gcse-ultimate-bundle','spanish','paper','GCSE Spanish Practice Paper','Spanish','AQA','GCSE Spanish Practice Paper',NULL,true,24)
) AS v(bundle_slug, slug, kind, title, subject, exam_board, paper_label, product_key, coming_soon, sort_order)
JOIN public.bundles b ON b.slug = v.bundle_slug;