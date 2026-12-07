ALTER TABLE public.user_exams
  ADD COLUMN IF NOT EXISTS reminder_milestones integer[] NOT NULL DEFAULT '{}'::integer[];

COMMENT ON COLUMN public.user_exams.reminder_milestones IS 'Exam-reminder milestones already emailed: 14, 7, 3, 1 or 0 days before the exam.';