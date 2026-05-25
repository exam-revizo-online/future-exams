-- Grant EXECUTE on has_role to authenticated (and anon for public SELECT policies that reference it)
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, anon, service_role;

-- Lock down blocked_identities: remove public read, admin-only
DROP POLICY IF EXISTS "Public read blocked_identities" ON public.blocked_identities;

-- Lock down user_roles inserts by users: the "Admins manage roles" FOR ALL policy already
-- prevents non-admin writes (no permissive policy grants INSERT/UPDATE/DELETE to users),
-- but make this explicit by also revoking any direct table privileges from authenticated.
REVOKE INSERT, UPDATE, DELETE ON public.user_roles FROM authenticated, anon;

-- Purchases: keep user SELECT + admin ALL, but disallow direct client INSERT/UPDATE/DELETE.
-- Server functions write via the authenticated supabase client (RLS as user), so we keep
-- a narrow INSERT policy scoped to own user_id and status='pending' with amount validated
-- server-side. Remove the broad "Users create own purchases" and replace with a tighter one
-- that still allows the checkout server fn to insert the pending row.
DROP POLICY IF EXISTS "Users create own purchases" ON public.purchases;
-- No client INSERT/UPDATE/DELETE policy → only service_role (admin client) can write.
-- Checkout server fn will be updated to use supabaseAdmin for the insert.