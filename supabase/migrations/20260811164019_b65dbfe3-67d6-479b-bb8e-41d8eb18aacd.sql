-- ============ paper_variants: public catalogue of purchasable versions ============
CREATE TABLE public.paper_variants (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  variant_id text NOT NULL UNIQUE,
  product_key text NOT NULL,
  subject text NOT NULL,
  board_style text NOT NULL,
  tier text,
  paper_id text NOT NULL,
  paper_label text NOT NULL,
  academic_year text NOT NULL DEFAULT '2025/26',
  library_key text NOT NULL,
  total_marks integer NOT NULL DEFAULT 80,
  time_allowed text NOT NULL DEFAULT '1 hour 30 minutes',
  active boolean NOT NULL DEFAULT true,
  coming_soon boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.paper_variants TO anon;
GRANT SELECT ON public.paper_variants TO authenticated;
GRANT ALL ON public.paper_variants TO service_role;

ALTER TABLE public.paper_variants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active paper variants"
  ON public.paper_variants FOR SELECT
  TO anon, authenticated
  USING (active = true);

CREATE INDEX idx_paper_variants_product ON public.paper_variants(product_key);
CREATE INDEX idx_paper_variants_lookup ON public.paper_variants(product_key, board_style, tier, paper_id);

CREATE TRIGGER paper_variants_set_updated_at
  BEFORE UPDATE ON public.paper_variants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ entitlement_variants: exactly which version a member owns ============
CREATE TABLE public.entitlement_variants (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id text,
  guest_id text,
  purchase_id uuid REFERENCES public.purchases(id) ON DELETE CASCADE,
  product_key text NOT NULL,
  variant_id text NOT NULL,
  subject text NOT NULL,
  board_style text NOT NULL,
  tier text,
  paper_id text NOT NULL,
  paper_label text NOT NULL,
  source text NOT NULL DEFAULT 'purchase',
  selected_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.entitlement_variants TO service_role;

ALTER TABLE public.entitlement_variants ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX idx_entitlement_variants_unique
  ON public.entitlement_variants(coalesce(purchase_id::text, ''), product_key, variant_id);
CREATE INDEX idx_entitlement_variants_user ON public.entitlement_variants(user_id);
CREATE INDEX idx_entitlement_variants_guest ON public.entitlement_variants(guest_id);
CREATE INDEX idx_entitlement_variants_product ON public.entitlement_variants(user_id, product_key);

CREATE TRIGGER entitlement_variants_set_updated_at
  BEFORE UPDATE ON public.entitlement_variants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ bundle_configurations: per-subject choices for a bundle buy ============
CREATE TABLE public.bundle_configurations (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  purchase_id uuid REFERENCES public.purchases(id) ON DELETE CASCADE,
  bundle_id uuid REFERENCES public.bundles(id) ON DELETE SET NULL,
  user_id text,
  guest_id text,
  config jsonb NOT NULL DEFAULT '[]'::jsonb,
  completed boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.bundle_configurations TO service_role;

ALTER TABLE public.bundle_configurations ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX idx_bundle_configurations_purchase
  ON public.bundle_configurations(purchase_id);
CREATE INDEX idx_bundle_configurations_user ON public.bundle_configurations(user_id);

CREATE TRIGGER bundle_configurations_set_updated_at
  BEFORE UPDATE ON public.bundle_configurations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ question_bank: metadata for originality + quality checks ============
CREATE TABLE public.question_bank (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  variant_id text NOT NULL,
  product_key text NOT NULL,
  subject text NOT NULL,
  board_style text NOT NULL,
  tier text,
  paper_id text NOT NULL,
  question_number text NOT NULL,
  topic text,
  assessment_objective text,
  question_type text,
  command_word text,
  marks integer NOT NULL DEFAULT 1,
  difficulty smallint NOT NULL DEFAULT 3,
  diagram_required boolean NOT NULL DEFAULT false,
  content_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.question_bank TO service_role;

ALTER TABLE public.question_bank ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_question_bank_variant ON public.question_bank(variant_id);
CREATE INDEX idx_question_bank_hash ON public.question_bank(content_hash);
CREATE INDEX idx_question_bank_subject ON public.question_bank(subject, board_style, tier, paper_id);