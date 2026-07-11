
DROP POLICY IF EXISTS "Authenticated read chat_groups" ON public.chat_groups;

CREATE POLICY "Members read matching chat_groups"
ON public.chat_groups FOR SELECT
TO authenticated
USING (
  NOT public.is_chat_banned(auth.uid())
  AND public.user_matches_group(auth.uid(), id)
);

CREATE POLICY "Members read visible chat_messages"
ON public.chat_messages FOR SELECT
TO authenticated
USING (
  visible = true
  AND NOT public.is_chat_banned(auth.uid())
  AND public.user_matches_group(auth.uid(), group_id)
);

CREATE POLICY "Users read own chat_messages"
ON public.chat_messages FOR SELECT
TO authenticated
USING (auth.uid() = user_id);
