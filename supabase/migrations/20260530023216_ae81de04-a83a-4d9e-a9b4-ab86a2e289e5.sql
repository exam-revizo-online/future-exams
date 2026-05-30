-- chat_groups
CREATE TABLE public.chat_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  qualification text NOT NULL,
  subject text NOT NULL,
  exam_board text NOT NULL,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (qualification, subject, exam_board)
);
CREATE INDEX idx_chat_groups_lookup ON public.chat_groups (qualification, exam_board, subject);
GRANT SELECT ON public.chat_groups TO authenticated;
GRANT ALL ON public.chat_groups TO service_role;
ALTER TABLE public.chat_groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated read chat_groups"
  ON public.chat_groups FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage chat_groups"
  ON public.chat_groups FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- chat_messages
CREATE TABLE public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.chat_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  content text NOT NULL,
  image_path text,
  flagged boolean NOT NULL DEFAULT false,
  flagged_reason text,
  visible boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_chat_messages_group_created ON public.chat_messages (group_id, created_at DESC);
CREATE INDEX idx_chat_messages_user ON public.chat_messages (user_id);
GRANT SELECT, INSERT ON public.chat_messages TO authenticated;
GRANT ALL ON public.chat_messages TO service_role;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- chat_warnings
CREATE TABLE public.chat_warnings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  message_id uuid REFERENCES public.chat_messages(id) ON DELETE SET NULL,
  group_id uuid REFERENCES public.chat_groups(id) ON DELETE SET NULL,
  level text NOT NULL CHECK (level IN ('first','second','final')),
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_chat_warnings_user ON public.chat_warnings (user_id, created_at DESC);
GRANT SELECT ON public.chat_warnings TO authenticated;
GRANT ALL ON public.chat_warnings TO service_role;
ALTER TABLE public.chat_warnings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own warnings"
  ON public.chat_warnings FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "Admins manage chat_warnings"
  ON public.chat_warnings FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- chat_bans
CREATE TABLE public.chat_bans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  reason text NOT NULL,
  banned_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_chat_bans_user ON public.chat_bans (user_id, banned_until);
GRANT SELECT ON public.chat_bans TO authenticated;
GRANT ALL ON public.chat_bans TO service_role;
ALTER TABLE public.chat_bans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own bans"
  ON public.chat_bans FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "Admins manage chat_bans"
  ON public.chat_bans FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Helper functions (now that tables exist)
CREATE OR REPLACE FUNCTION public.user_matches_group(_user_id uuid, _group_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.chat_groups g
    JOIN public.profiles p ON p.id = _user_id
    WHERE g.id = _group_id
      AND lower(g.qualification) = lower(coalesce(p.qualification, ''))
      AND lower(g.exam_board) = lower(coalesce(p.exam_board, ''))
      AND g.subject = ANY(coalesce(p.subjects, '{}'::text[]))
  );
$$;

CREATE OR REPLACE FUNCTION public.is_chat_banned(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.chat_bans
    WHERE user_id = _user_id AND (banned_until IS NULL OR banned_until > now())
  );
$$;

-- chat_messages policies (after helper functions)
CREATE POLICY "Members read visible messages"
  ON public.chat_messages FOR SELECT TO authenticated
  USING (visible = true AND public.user_matches_group(auth.uid(), group_id));
CREATE POLICY "Users read own messages even if hidden"
  ON public.chat_messages FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "Members send messages"
  ON public.chat_messages FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND public.user_matches_group(auth.uid(), group_id)
    AND NOT public.is_chat_banned(auth.uid())
  );
CREATE POLICY "Admins manage chat_messages"
  ON public.chat_messages FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Educudo conversations
CREATE TABLE public.educudo_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL DEFAULT 'New chat',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_educudo_conv_user ON public.educudo_conversations (user_id, updated_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.educudo_conversations TO authenticated;
GRANT ALL ON public.educudo_conversations TO service_role;
ALTER TABLE public.educudo_conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users own educudo_conversations"
  ON public.educudo_conversations FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE TRIGGER educudo_conv_updated_at
  BEFORE UPDATE ON public.educudo_conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Educudo messages
CREATE TABLE public.educudo_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.educudo_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('user','assistant','system')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_educudo_msg_conv ON public.educudo_messages (conversation_id, created_at);
GRANT SELECT, INSERT, DELETE ON public.educudo_messages TO authenticated;
GRANT ALL ON public.educudo_messages TO service_role;
ALTER TABLE public.educudo_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users own educudo_messages"
  ON public.educudo_messages FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;

-- Storage: chat-images private bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('chat-images', 'chat-images', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users upload own chat images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'chat-images'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users read own chat images"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'chat-images'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Seed: create chat groups from existing predicted_papers combos
INSERT INTO public.chat_groups (qualification, subject, exam_board, name)
SELECT DISTINCT
  pp.qualification, pp.subject, pp.exam_board,
  pp.qualification || ' ' || pp.subject || ' (' || pp.exam_board || ')'
FROM public.predicted_papers pp
ON CONFLICT (qualification, subject, exam_board) DO NOTHING;