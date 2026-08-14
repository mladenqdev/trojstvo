-- Web push notifikacije: pretplate po uredjaju + triger koji na svaki INSERT
-- u notifications preko pg_net zove edge funkciju send-push.
--
-- app_config drzi URL funkcije i deljeni secret jer se razlikuju lokal/prod.
-- Posle pokretanja migracije ubaciti vrednosti (primer za produkciju):
--   INSERT INTO app_config (key, value) VALUES
--     ('push_fn_url', 'https://<project-ref>.supabase.co/functions/v1/send-push'),
--     ('push_fn_secret', '<isti PUSH_FN_SECRET kao u secrets edge funkcije>');

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint TEXT UNIQUE NOT NULL,
  subscription JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'push_subscriptions' AND policyname = 'Allow all'
  ) THEN
    CREATE POLICY "Allow all" ON push_subscriptions
      FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;

-- Konfiguracija dostupna samo triggeru (RLS bez politika = nedostupno kroz API)
CREATE TABLE IF NOT EXISTS app_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE OR REPLACE FUNCTION notify_push()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  fn_url TEXT;
  fn_secret TEXT;
BEGIN
  SELECT value INTO fn_url FROM app_config WHERE key = 'push_fn_url';
  IF fn_url IS NULL THEN
    RETURN NEW; -- push nije konfigurisan, ne smetaj upisu
  END IF;
  SELECT value INTO fn_secret FROM app_config WHERE key = 'push_fn_secret';

  PERFORM net.http_post(
    url := fn_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-push-secret', COALESCE(fn_secret, '')
    ),
    body := jsonb_build_object('record', to_jsonb(NEW))
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS notifications_push ON notifications;
CREATE TRIGGER notifications_push
  AFTER INSERT ON notifications
  FOR EACH ROW EXECUTE FUNCTION notify_push();
