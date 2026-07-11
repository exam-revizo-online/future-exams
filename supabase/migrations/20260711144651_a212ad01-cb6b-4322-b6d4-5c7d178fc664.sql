
CREATE TABLE public.study_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  subject text NOT NULL,
  topic text NOT NULL,
  minutes integer NOT NULL DEFAULT 0,
  confidence integer NOT NULL DEFAULT 3 CHECK (confidence BETWEEN 1 AND 5),
  did_questions boolean NOT NULL DEFAULT false,
  questions_total integer NOT NULL DEFAULT 0,
  questions_correct integer NOT NULL DEFAULT 0,
  did_past_paper boolean NOT NULL DEFAULT false,
  past_paper_percent integer,
  used_flashcards boolean NOT NULL DEFAULT false,
  remind_later boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.study_sessions TO service_role;

ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "service role manages study sessions"
  ON public.study_sessions FOR ALL
  USING (true) WITH CHECK (true);

CREATE INDEX study_sessions_user_created_idx
  ON public.study_sessions (user_id, created_at DESC);
CREATE INDEX study_sessions_user_subject_idx
  ON public.study_sessions (user_id, subject);
