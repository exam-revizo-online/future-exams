-- 1. Which GCSE subjects a capped Pass tier member has chosen.
CREATE TABLE public.pass_subject_selections (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id text NOT NULL,
  product_key text NOT NULL,
  plan_key text NOT NULL,
  selected_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT pass_subject_selections_unique UNIQUE (user_id, product_key)
);

CREATE INDEX idx_pass_subject_selections_user ON public.pass_subject_selections(user_id);

GRANT ALL ON public.pass_subject_selections TO service_role;
ALTER TABLE public.pass_subject_selections ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER pass_subject_selections_set_updated_at
  BEFORE UPDATE ON public.pass_subject_selections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Diamond (and future tier) launch waitlist.
CREATE TABLE public.pass_waitlist (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email text NOT NULL,
  user_id text,
  plan_key text NOT NULL DEFAULT 'revizo_pass_diamond',
  source text,
  notified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT pass_waitlist_unique UNIQUE (email, plan_key)
);

CREATE INDEX idx_pass_waitlist_plan ON public.pass_waitlist(plan_key);

GRANT ALL ON public.pass_waitlist TO service_role;
ALTER TABLE public.pass_waitlist ENABLE ROW LEVEL SECURITY;

-- 3. Grandfather every existing subscriber: they keep full GCSE access at the
-- price they already pay. Added with DEFAULT true so current rows backfill to
-- true, then flipped to false so new subscriptions follow the tier ladder.
ALTER TABLE public.subscriptions
  ADD COLUMN legacy_all_access boolean NOT NULL DEFAULT true;

ALTER TABLE public.subscriptions
  ALTER COLUMN legacy_all_access SET DEFAULT false;