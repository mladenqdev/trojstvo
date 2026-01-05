-- Add display_order column to authors table for custom ordering within same rank
ALTER TABLE authors ADD COLUMN IF NOT EXISTS display_order integer DEFAULT 0;

-- Update existing authors to have sequential display_order based on name
UPDATE authors SET display_order = subq.row_num
FROM (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY rank ORDER BY name) as row_num
  FROM authors
) as subq
WHERE authors.id = subq.id;
