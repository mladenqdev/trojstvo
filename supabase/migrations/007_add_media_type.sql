-- Add media_type column to photos table to support videos
ALTER TABLE photos ADD COLUMN IF NOT EXISTS media_type TEXT DEFAULT 'image';

-- Update existing records to be explicitly marked as images
UPDATE photos SET media_type = 'image' WHERE media_type IS NULL;
