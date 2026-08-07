DROP POLICY IF EXISTS "Public read bundles" ON public.bundles;
CREATE POLICY "Public read visible bundles" ON public.bundles
FOR SELECT USING (visible = true);

DROP POLICY IF EXISTS "Public read bundle_items" ON public.bundle_items;
CREATE POLICY "Public read visible bundle_items" ON public.bundle_items
FOR SELECT USING (EXISTS (
  SELECT 1 FROM public.bundles b WHERE b.id = bundle_items.bundle_id AND b.visible = true
));