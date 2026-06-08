
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

DROP POLICY IF EXISTS "Profiles insertable by owner" ON public.profiles;
DROP POLICY IF EXISTS "Profiles updatable by owner" ON public.profiles;
DROP POLICY IF EXISTS "Profiles viewable by owner" ON public.profiles;
DROP POLICY IF EXISTS "Admins manage purchases" ON public.purchases;
DROP POLICY IF EXISTS "Users read own purchases" ON public.purchases;
DROP POLICY IF EXISTS "Users own educudo_conversations" ON public.educudo_conversations;
DROP POLICY IF EXISTS "Users own educudo_messages" ON public.educudo_messages;
DROP POLICY IF EXISTS "Admins manage roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users view own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users delete own saved items" ON public.saved_items;
DROP POLICY IF EXISTS "Users insert own saved items" ON public.saved_items;
DROP POLICY IF EXISTS "Users read own saved items" ON public.saved_items;
DROP POLICY IF EXISTS "Admins manage chat_bans" ON public.chat_bans;
DROP POLICY IF EXISTS "Users read own bans" ON public.chat_bans;
DROP POLICY IF EXISTS "Admins manage chat_warnings" ON public.chat_warnings;
DROP POLICY IF EXISTS "Users read own warnings" ON public.chat_warnings;
DROP POLICY IF EXISTS "Admins manage chat_messages" ON public.chat_messages;
DROP POLICY IF EXISTS "Members read visible messages" ON public.chat_messages;
DROP POLICY IF EXISTS "Members send messages" ON public.chat_messages;
DROP POLICY IF EXISTS "Users read own messages even if hidden" ON public.chat_messages;
DROP POLICY IF EXISTS "Admins read blocked_identities" ON public.blocked_identities;
DROP POLICY IF EXISTS "Admins write exam_timetables" ON public.exam_timetables;
DROP POLICY IF EXISTS "Admins manage bundles" ON public.bundles;
DROP POLICY IF EXISTS "Admins manage past_papers" ON public.past_papers;
DROP POLICY IF EXISTS "Admins manage predicted_papers" ON public.predicted_papers;
DROP POLICY IF EXISTS "Admins manage qualifications" ON public.qualifications;
DROP POLICY IF EXISTS "Admins manage exam_boards" ON public.exam_boards;
DROP POLICY IF EXISTS "Admins manage subjects" ON public.subjects;
DROP POLICY IF EXISTS "Admins manage suppressed_emails" ON public.suppressed_emails;
DROP POLICY IF EXISTS "Admins manage banned_usernames" ON public.banned_usernames;
DROP POLICY IF EXISTS "Admins manage chat_groups" ON public.chat_groups;
DROP POLICY IF EXISTS "Owners can read purchased predicted papers" ON storage.objects;

-- All ancillary admin-write policies that depend on has_role(uuid,...) — drop so we can recreate the function
DROP POLICY IF EXISTS "Admins write qualifications" ON public.qualifications;
DROP POLICY IF EXISTS "Admins write exam_boards" ON public.exam_boards;
DROP POLICY IF EXISTS "Admins write subjects" ON public.subjects;
DROP POLICY IF EXISTS "Admins write past_papers" ON public.past_papers;
DROP POLICY IF EXISTS "Admins write predicted_papers" ON public.predicted_papers;
DROP POLICY IF EXISTS "Admins write banned_usernames" ON public.banned_usernames;
DROP POLICY IF EXISTS "Admins write bundles" ON public.bundles;

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;
ALTER TABLE public.purchases DROP CONSTRAINT IF EXISTS purchases_user_id_fkey;
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_user_id_fkey;

ALTER TABLE public.profiles ALTER COLUMN id TYPE text USING id::text;
ALTER TABLE public.purchases ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.educudo_conversations ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.educudo_messages ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.user_roles ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.saved_items ALTER COLUMN user_id TYPE text USING user_id::text;

DROP FUNCTION IF EXISTS public.has_role(uuid, app_role);
CREATE OR REPLACE FUNCTION public.has_role(_user_id text, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id::text, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id::text, 'student');
  RETURN NEW;
END;
$$;

GRANT ALL ON public.profiles TO service_role;
GRANT ALL ON public.purchases TO service_role;
GRANT ALL ON public.educudo_conversations TO service_role;
GRANT ALL ON public.educudo_messages TO service_role;
GRANT ALL ON public.user_roles TO service_role;
GRANT ALL ON public.saved_items TO service_role;
