
ALTER TABLE public.purchases ADD COLUMN IF NOT EXISTS pdf_path TEXT;

INSERT INTO storage.buckets (id, name, public)
VALUES ('predicted-papers', 'predicted-papers', false)
ON CONFLICT (id) DO NOTHING;

-- No public storage policies: only service-role server code touches this bucket.
-- Signed URLs (issued by server functions after ownership check) provide access.
