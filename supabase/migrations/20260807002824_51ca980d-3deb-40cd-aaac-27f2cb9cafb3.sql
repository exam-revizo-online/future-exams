UPDATE public.bundles SET coming_soon = false WHERE slug = 'gcse-languages-bundle';
UPDATE public.bundle_items SET coming_soon = false WHERE bundle_id IN (SELECT id FROM public.bundles WHERE slug = 'gcse-languages-bundle');
UPDATE public.bundles SET sale_ends_at = now() + interval '90 days' WHERE slug = 'gcse-ultimate-bundle';