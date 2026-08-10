-- 1. Topic catalogue (public reference data)
CREATE TABLE public.topic_catalogue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  qualification text NOT NULL DEFAULT 'GCSE',
  subject text NOT NULL,
  topic text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (qualification, subject, topic)
);
GRANT SELECT ON public.topic_catalogue TO anon;
GRANT SELECT ON public.topic_catalogue TO authenticated;
GRANT ALL ON public.topic_catalogue TO service_role;
ALTER TABLE public.topic_catalogue ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Topic catalogue is public" ON public.topic_catalogue FOR SELECT USING (true);

-- 2. Question attempts (raw performance truth)
CREATE TABLE public.question_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  subject text NOT NULL,
  topic text NOT NULL,
  concept text,
  question_text text NOT NULL,
  question_hash text NOT NULL,
  chosen text,
  correct boolean NOT NULL DEFAULT false,
  marks_awarded integer NOT NULL DEFAULT 0,
  marks_total integer NOT NULL DEFAULT 1,
  session_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX question_attempts_user_created_idx ON public.question_attempts (user_id, created_at DESC);
CREATE INDEX question_attempts_user_topic_idx ON public.question_attempts (user_id, subject, topic);
GRANT SELECT, INSERT ON public.question_attempts TO authenticated;
GRANT ALL ON public.question_attempts TO service_role;
ALTER TABLE public.question_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Attempts are private" ON public.question_attempts FOR SELECT TO authenticated USING (user_id = (auth.jwt() ->> 'sub'));
CREATE POLICY "Insert own attempts" ON public.question_attempts FOR INSERT TO authenticated WITH CHECK (user_id = (auth.jwt() ->> 'sub'));

-- 3. Mistakes (one row per concept the student keeps missing)
CREATE TABLE public.mistakes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  subject text NOT NULL,
  topic text NOT NULL,
  concept text NOT NULL,
  misses integer NOT NULL DEFAULT 1,
  review_count integer NOT NULL DEFAULT 0,
  last_missed_at timestamptz NOT NULL DEFAULT now(),
  last_reviewed_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, subject, topic, concept)
);
CREATE INDEX mistakes_user_open_idx ON public.mistakes (user_id, resolved_at, last_missed_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mistakes TO authenticated;
GRANT ALL ON public.mistakes TO service_role;
ALTER TABLE public.mistakes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Mistakes are private" ON public.mistakes FOR SELECT TO authenticated USING (user_id = (auth.jwt() ->> 'sub'));
CREATE POLICY "Manage own mistakes" ON public.mistakes FOR ALL TO authenticated USING (user_id = (auth.jwt() ->> 'sub')) WITH CHECK (user_id = (auth.jwt() ->> 'sub'));
CREATE TRIGGER mistakes_set_updated_at BEFORE UPDATE ON public.mistakes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Achievements
CREATE TABLE public.achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  key text NOT NULL,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  earned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, key)
);
GRANT SELECT ON public.achievements TO authenticated;
GRANT ALL ON public.achievements TO service_role;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Achievements are private" ON public.achievements FOR SELECT TO authenticated USING (user_id = (auth.jwt() ->> 'sub'));

-- 5. Seed the topic catalogue (GCSE)
INSERT INTO public.topic_catalogue (qualification, subject, topic, sort_order) VALUES
('GCSE','Maths','Number',1),('GCSE','Maths','Algebra',2),('GCSE','Maths','Ratio, proportion and rates of change',3),('GCSE','Maths','Geometry and measures',4),('GCSE','Maths','Probability',5),('GCSE','Maths','Statistics',6),('GCSE','Maths','Quadratic equations',7),('GCSE','Maths','Simultaneous equations',8),('GCSE','Maths','Trigonometry',9),('GCSE','Maths','Graphs',10),
('GCSE','Biology','Cell biology',1),('GCSE','Biology','Organisation',2),('GCSE','Biology','Infection and response',3),('GCSE','Biology','Bioenergetics',4),('GCSE','Biology','Homeostasis and response',5),('GCSE','Biology','Inheritance, variation and evolution',6),('GCSE','Biology','Ecology',7),
('GCSE','Chemistry','Atomic structure and the periodic table',1),('GCSE','Chemistry','Bonding, structure and properties',2),('GCSE','Chemistry','Quantitative chemistry',3),('GCSE','Chemistry','Chemical changes',4),('GCSE','Chemistry','Energy changes',5),('GCSE','Chemistry','Rate and extent of chemical change',6),('GCSE','Chemistry','Organic chemistry',7),('GCSE','Chemistry','Chemical analysis',8),('GCSE','Chemistry','Chemistry of the atmosphere',9),('GCSE','Chemistry','Using resources',10),
('GCSE','Physics','Energy',1),('GCSE','Physics','Electricity',2),('GCSE','Physics','Particle model of matter',3),('GCSE','Physics','Atomic structure',4),('GCSE','Physics','Forces',5),('GCSE','Physics','Waves',6),('GCSE','Physics','Magnetism and electromagnetism',7),('GCSE','Physics','Space physics',8),
('GCSE','Combined Science','Cell biology',1),('GCSE','Combined Science','Organisation',2),('GCSE','Combined Science','Infection and response',3),('GCSE','Combined Science','Bioenergetics',4),('GCSE','Combined Science','Atomic structure and the periodic table',5),('GCSE','Combined Science','Bonding and structure',6),('GCSE','Combined Science','Chemical changes',7),('GCSE','Combined Science','Energy',8),('GCSE','Combined Science','Electricity',9),('GCSE','Combined Science','Forces',10),('GCSE','Combined Science','Waves',11),
('GCSE','English Literature','Shakespeare',1),('GCSE','English Literature','19th-century novel',2),('GCSE','English Literature','Modern text',3),('GCSE','English Literature','Poetry anthology',4),('GCSE','English Literature','Unseen poetry',5),('GCSE','English Literature','Language analysis',6),('GCSE','English Literature','Context and themes',7),
('GCSE','English Language','Reading comprehension',1),('GCSE','English Language','Language analysis',2),('GCSE','English Language','Structure analysis',3),('GCSE','English Language','Comparing texts',4),('GCSE','English Language','Descriptive writing',5),('GCSE','English Language','Persuasive writing',6),('GCSE','English Language','Spelling, punctuation and grammar',7),
('GCSE','Geography','Natural hazards',1),('GCSE','Geography','The living world',2),('GCSE','Geography','Physical landscapes in the UK',3),('GCSE','Geography','Urban issues and challenges',4),('GCSE','Geography','The changing economic world',5),('GCSE','Geography','Resource management',6),('GCSE','Geography','Fieldwork and skills',7),
('GCSE','History','Medicine through time',1),('GCSE','History','Weimar and Nazi Germany',2),('GCSE','History','Elizabethan England',3),('GCSE','History','Cold War',4),('GCSE','History','American West',5),('GCSE','History','Source analysis skills',6),
('GCSE','Business','Business in the real world',1),('GCSE','Business','Influences on business',2),('GCSE','Business','Business operations',3),('GCSE','Business','Human resources',4),('GCSE','Business','Marketing',5),('GCSE','Business','Finance',6),
('GCSE','Computer Science','Algorithms',1),('GCSE','Computer Science','Programming fundamentals',2),('GCSE','Computer Science','Data representation',3),('GCSE','Computer Science','Computer systems',4),('GCSE','Computer Science','Networks',5),('GCSE','Computer Science','Cyber security',6),('GCSE','Computer Science','Ethical, legal and environmental impacts',7),
('GCSE','Sociology','Families',1),('GCSE','Sociology','Education',2),('GCSE','Sociology','Crime and deviance',3),('GCSE','Sociology','Social stratification',4),('GCSE','Sociology','Research methods',5),
('GCSE','Religious Studies','Christianity beliefs',1),('GCSE','Religious Studies','Christianity practices',2),('GCSE','Religious Studies','Islam beliefs',3),('GCSE','Religious Studies','Islam practices',4),('GCSE','Religious Studies','Relationships and families',5),('GCSE','Religious Studies','Religion and life',6),('GCSE','Religious Studies','Peace and conflict',7),('GCSE','Religious Studies','Crime and punishment',8);
