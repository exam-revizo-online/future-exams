
-- 1. Extend the role enum for future extensibility
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid=e.enumtypid WHERE t.typname='app_role' AND e.enumlabel='moderator') THEN
    ALTER TYPE public.app_role ADD VALUE 'moderator';
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid=e.enumtypid WHERE t.typname='app_role' AND e.enumlabel='teacher') THEN
    ALTER TYPE public.app_role ADD VALUE 'teacher';
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid=e.enumtypid WHERE t.typname='app_role' AND e.enumlabel='content_editor') THEN
    ALTER TYPE public.app_role ADD VALUE 'content_editor';
  END IF;
END $$;

-- 2. Assign admin role to the Revizzo_admin account
INSERT INTO public.user_roles (user_id, role)
VALUES ('user_3Elxzx25aInhxke6pw1UrHkS1D6', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;

-- 3. Admin audit log
CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_audit_log_created_at_idx ON public.admin_audit_log (created_at DESC);
CREATE INDEX IF NOT EXISTS admin_audit_log_actor_idx ON public.admin_audit_log (actor_id);

GRANT SELECT ON public.admin_audit_log TO authenticated;
GRANT ALL ON public.admin_audit_log TO service_role;

ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read audit log"
  ON public.admin_audit_log FOR SELECT TO authenticated
  USING (public.has_role((auth.jwt() ->> 'sub')::text, 'admin'::app_role));

-- 4. Announcements
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  published BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  author_id TEXT NOT NULL,
  featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS announcements_published_idx ON public.announcements (published, published_at DESC);

GRANT SELECT ON public.announcements TO authenticated;
GRANT SELECT ON public.announcements TO anon;
GRANT ALL ON public.announcements TO service_role;

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read published announcements"
  ON public.announcements FOR SELECT TO anon, authenticated
  USING (published = true);

CREATE POLICY "Admins can read all announcements"
  ON public.announcements FOR SELECT TO authenticated
  USING (public.has_role((auth.jwt() ->> 'sub')::text, 'admin'::app_role));

CREATE TRIGGER announcements_set_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. Complimentary entitlement helper for admins
CREATE OR REPLACE FUNCTION public.has_admin_entitlement(_user_id text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(_user_id, 'admin'::app_role);
$$;

REVOKE ALL ON FUNCTION public.has_admin_entitlement(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_admin_entitlement(text) TO service_role;
