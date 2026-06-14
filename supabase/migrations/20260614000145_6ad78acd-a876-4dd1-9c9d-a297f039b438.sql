
-- Support tickets sequence + table
CREATE SEQUENCE IF NOT EXISTS public.support_ticket_seq START 1;

CREATE OR REPLACE FUNCTION public.generate_support_ticket_id()
RETURNS text
LANGUAGE sql
VOLATILE
SET search_path = public
AS $$
  SELECT 'REV-' || lpad(nextval('public.support_ticket_seq')::text, 6, '0')
$$;

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id text NOT NULL UNIQUE DEFAULT public.generate_support_ticket_id(),
  user_id text,
  user_email text,
  logged_in boolean NOT NULL DEFAULT false,
  message text NOT NULL,
  page_url text,
  user_agent text,
  quick_check_passed boolean DEFAULT true,
  status text NOT NULL DEFAULT 'pending_admin_response',
  email_sent boolean NOT NULL DEFAULT false,
  last_response_at timestamptz,
  rating int,
  feedback text,
  closure_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.support_tickets TO authenticated;
GRANT ALL ON public.support_tickets TO service_role;
GRANT USAGE ON SEQUENCE public.support_ticket_seq TO authenticated, service_role;

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users read own tickets"
  ON public.support_tickets FOR SELECT
  TO authenticated
  USING (user_id = (auth.jwt() ->> 'sub'));

CREATE POLICY "service role manages tickets"
  ON public.support_tickets FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

CREATE TRIGGER support_tickets_set_updated_at
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
