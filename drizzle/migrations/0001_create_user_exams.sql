CREATE TABLE public.user_exams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  subject text NOT NULL,
  paper_name text,
  exam_board text,
  exam_date timestamptz NOT NULL,
  train_for_exam boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.user_exams TO service_role;
ALTER TABLE public.user_exams ENABLE ROW LEVEL SECURITY;
CREATE INDEX user_exams_user_date_idx ON public.user_exams (user_id, exam_date);