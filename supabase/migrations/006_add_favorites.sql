-- Favorites table for saving posts
CREATE TABLE favorites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, post_id)
);

CREATE INDEX idx_favorites_user_id ON favorites(user_id);
CREATE INDEX idx_favorites_post_id ON favorites(post_id);

-- Enable RLS
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Favorites are viewable by everyone" ON favorites
  FOR SELECT USING (true);

CREATE POLICY "Anyone can create favorites" ON favorites
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can delete favorites" ON favorites
  FOR DELETE USING (true);

-- Enable realtime for favorites
ALTER PUBLICATION supabase_realtime ADD TABLE favorites;
