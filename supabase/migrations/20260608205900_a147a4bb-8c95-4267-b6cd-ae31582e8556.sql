
-- Drop any prior version so this is idempotent
SELECT cron.unschedule('revizo-scheduled-emails')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'revizo-scheduled-emails');

SELECT cron.schedule(
  'revizo-scheduled-emails',
  '*/30 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://project--c7b357cb-d4ae-41db-8a8f-97d7ba1a9a1c.lovable.app/api/public/cron/send-scheduled-emails',
    headers := '{"Content-Type":"application/json","apikey":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV0ZmR4aGJpc3VvcWxqeGdhbmJ1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkyOTcwODgsImV4cCI6MjA5NDg3MzA4OH0.ij48dtAvy5VnJLJd3bszXvgYEsmE9aGOm3NpbI6V0S8"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);
