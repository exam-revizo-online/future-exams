
-- profiles: account status + deletion metadata
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_status text NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS deletion_requested_at timestamptz,
  ADD COLUMN IF NOT EXISTS reactivated_at timestamptz,
  ADD COLUMN IF NOT EXISTS deletion_reason text,
  ADD COLUMN IF NOT EXISTS deletion_reason_details text;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_account_status_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_account_status_check
  CHECK (account_status IN ('active','pending_deletion','deactivated'));

CREATE INDEX IF NOT EXISTS profiles_account_status_idx
  ON public.profiles(account_status)
  WHERE account_status <> 'active';

-- purchases: refund + unlock tracking
ALTER TABLE public.purchases
  ADD COLUMN IF NOT EXISTS stripe_payment_intent_id text,
  ADD COLUMN IF NOT EXISTS refund_status text NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS stripe_refund_id text,
  ADD COLUMN IF NOT EXISTS refund_reason text,
  ADD COLUMN IF NOT EXISTS refunded_at timestamptz,
  ADD COLUMN IF NOT EXISTS refund_checked_at timestamptz,
  ADD COLUMN IF NOT EXISTS unlock_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS unlock_error text,
  ADD COLUMN IF NOT EXISTS access_granted_at timestamptz;

ALTER TABLE public.purchases
  DROP CONSTRAINT IF EXISTS purchases_refund_status_check;
ALTER TABLE public.purchases
  ADD CONSTRAINT purchases_refund_status_check
  CHECK (refund_status IN ('none','pending','refunded','failed','denied'));

CREATE INDEX IF NOT EXISTS purchases_stripe_payment_intent_idx
  ON public.purchases(stripe_payment_intent_id)
  WHERE stripe_payment_intent_id IS NOT NULL;

-- support_tickets: link to purchase + refund outcome
ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS purchase_id uuid REFERENCES public.purchases(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS refund_status text,
  ADD COLUMN IF NOT EXISTS stripe_refund_id text;
