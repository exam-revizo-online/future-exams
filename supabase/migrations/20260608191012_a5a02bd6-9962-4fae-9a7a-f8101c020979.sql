
ALTER TABLE public.purchases ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.purchases ADD COLUMN IF NOT EXISTS guest_id text;
ALTER TABLE public.purchases ADD COLUMN IF NOT EXISTS guest_email text;
CREATE INDEX IF NOT EXISTS idx_purchases_guest ON public.purchases (guest_id, status, created_at DESC);
ALTER TABLE public.purchases ADD CONSTRAINT purchases_owner_present CHECK (user_id IS NOT NULL OR guest_id IS NOT NULL);
