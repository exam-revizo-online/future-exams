DO $$
DECLARE
  v_service_key TEXT;
  v_url TEXT := 'https://project--c7b357cb-d4ae-41db-8a8f-97d7ba1a9a1c.lovable.app/api/public/cron/send-scheduled-emails';
  v_jobid BIGINT;
BEGIN
  SELECT decrypted_secret INTO v_service_key
  FROM vault.decrypted_secrets
  WHERE name = 'email_queue_service_role_key'
  LIMIT 1;

  IF v_service_key IS NULL THEN
    RAISE NOTICE 'email_queue_service_role_key not found in vault; skipping cron update';
    RETURN;
  END IF;

  SELECT jobid INTO v_jobid FROM cron.job WHERE jobname = 'revizo-send-scheduled-emails';
  IF v_jobid IS NOT NULL THEN
    PERFORM cron.unschedule('revizo-send-scheduled-emails');
  END IF;

  PERFORM cron.schedule(
    'revizo-send-scheduled-emails',
    '*/30 * * * *',
    format(
      $cmd$SELECT net.http_post(
        url := %L,
        headers := jsonb_build_object('Content-Type','application/json','Authorization', 'Bearer ' || %L),
        body := '{}'::jsonb
      );$cmd$,
      v_url,
      v_service_key
    )
  );
END$$;