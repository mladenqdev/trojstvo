-- youtube_search_cache je svojevremeno napravljena direktno u produkciji,
-- mimo migracija. Ova migracija je uvodi u zvanicni tok da lokalni stack
-- (i svaka buduca baza) ima istu semu. U produkciji je bezbedna zbog IF NOT EXISTS.

CREATE TABLE IF NOT EXISTS youtube_search_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  search_query TEXT UNIQUE NOT NULL,
  video_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE youtube_search_cache ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'youtube_search_cache' AND policyname = 'Allow all'
  ) THEN
    CREATE POLICY "Allow all" ON youtube_search_cache
      FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;
