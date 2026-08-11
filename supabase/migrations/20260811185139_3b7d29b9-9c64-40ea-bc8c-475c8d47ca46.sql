ALTER TABLE public.saved_items DROP CONSTRAINT saved_items_item_type_check;
ALTER TABLE public.saved_items ADD CONSTRAINT saved_items_item_type_check
  CHECK (item_type = ANY (ARRAY['subject','qualification','past_paper','exam','tutor','revision_checklist']));