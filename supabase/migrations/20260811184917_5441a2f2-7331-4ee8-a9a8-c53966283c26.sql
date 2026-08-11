CREATE TABLE public.welcome_offers (
  user_id text PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  eligible boolean NOT NULL DEFAULT true,
  started_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  redeemed_at timestamptz,
  purchase_id uuid REFERENCES public.purchases(id) ON DELETE SET NULL,
  discount_type text,
  welcome_email_sent_at timestamptz,
  reminder_sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_welcome_offers_expires_at ON public.welcome_offers(expires_at);

GRANT ALL ON public.welcome_offers TO service_role;

ALTER TABLE public.welcome_offers ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER welcome_offers_set_updated_at
BEFORE UPDATE ON public.welcome_offers
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();