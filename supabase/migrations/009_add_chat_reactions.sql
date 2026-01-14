-- ===========================================
-- CHAT REACTIONS TABLE (emoji reactions on chat messages)
-- ===========================================

-- Create the table if it doesn't exist
CREATE TABLE IF NOT EXISTS chat_reactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message_id UUID NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(message_id, user_id, emoji)
);

CREATE INDEX IF NOT EXISTS idx_chat_reactions_message_id ON chat_reactions(message_id);

-- Enable RLS
ALTER TABLE chat_reactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Chat reactions are viewable by everyone" ON chat_reactions;
CREATE POLICY "Chat reactions are viewable by everyone" ON chat_reactions
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can create chat reactions" ON chat_reactions;
CREATE POLICY "Anyone can create chat reactions" ON chat_reactions
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can delete chat reactions" ON chat_reactions;
CREATE POLICY "Anyone can delete chat reactions" ON chat_reactions
  FOR DELETE USING (true);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE chat_reactions;

-- Set replica identity to full for realtime DELETE events
ALTER TABLE chat_reactions REPLICA IDENTITY FULL;
