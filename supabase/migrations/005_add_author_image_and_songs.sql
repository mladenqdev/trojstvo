-- Add image_url and songs columns to authors table
ALTER TABLE authors ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE authors ADD COLUMN IF NOT EXISTS songs JSONB DEFAULT '[]'::jsonb;

-- Songs will be stored as JSON array: [{"name": "Song Name", "url": "https://youtube.com/..."}]
