-- 1. Profiles: retire avatars, add priority access
ALTER TABLE public.profiles DROP COLUMN IF EXISTS avatar_url;
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS priority_access boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS priority_access_granted_at timestamptz;

-- 2. Paper releases (early access windows)
CREATE TABLE IF NOT EXISTS public.paper_releases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_key text NOT NULL UNIQUE,
  title text NOT NULL,
  subject text,
  qualification text,
  exam_board text,
  notes text,
  priority_release_at timestamptz NOT NULL DEFAULT now(),
  public_release_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.paper_releases TO anon;
GRANT SELECT ON public.paper_releases TO authenticated;
GRANT ALL ON public.paper_releases TO service_role;
ALTER TABLE public.paper_releases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Paper releases are publicly readable"
  ON public.paper_releases FOR SELECT USING (true);
CREATE TRIGGER paper_releases_set_updated_at
  BEFORE UPDATE ON public.paper_releases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Seasonal promo campaigns
CREATE TABLE IF NOT EXISTS public.promo_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  kind text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  cta_label text NOT NULL DEFAULT 'Learn more',
  cta_href text NOT NULL DEFAULT '/',
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  archived boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.promo_campaigns TO anon;
GRANT SELECT ON public.promo_campaigns TO authenticated;
GRANT ALL ON public.promo_campaigns TO service_role;
ALTER TABLE public.promo_campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active promo campaigns are publicly readable"
  ON public.promo_campaigns FOR SELECT USING (archived = false);
CREATE TRIGGER promo_campaigns_set_updated_at
  BEFORE UPDATE ON public.promo_campaigns
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.promo_campaigns (key, kind, title, body, cta_label, cta_href, starts_at, ends_at, sort_order) VALUES
  ('results-day-alevel-2026', 'results_day', 'A-Level Results Day 2026',
   'A-Level, AS and T-Level results are released from 8:00am on 13 August 2026. Read our calm, practical guide before the day.',
   'Read the guide', '/guides/a-level-results-day', '2026-07-20T00:00:00Z', '2026-08-19T23:59:59Z', 10),
  ('results-day-gcse-2026', 'results_day', 'GCSE Results Day 2026',
   'GCSE results are released from 8:00am on 20 August 2026. Know exactly what happens, and what to do if grades are not what you hoped.',
   'Read the guide', '/guides/gcse-results-day', '2026-07-20T00:00:00Z', '2026-08-21T23:59:59Z', 20),
  ('back-to-school-2026', 'back_to_school', 'Back to School 2026',
   'New year, clean start. Set up your subjects, targets and a weekly revision routine before term gets busy.',
   'Start your plan', '/guides/back-to-school', '2026-08-22T00:00:00Z', '2026-10-15T23:59:59Z', 30)
ON CONFLICT (key) DO NOTHING;

-- 4. Email preference state for early access + seasonal campaigns
ALTER TABLE public.email_preferences
  ADD COLUMN IF NOT EXISTS priority_release_alerts boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS last_release_alert_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_release_key text,
  ADD COLUMN IF NOT EXISTS seasonal_campaign_emails boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS last_seasonal_variant smallint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_seasonal_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_seasonal_key text;