-- Fix notification type constraint to include 'new_post'

-- Drop the existing constraint
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;

-- Add new constraint with 'new_post' type included
ALTER TABLE notifications ADD CONSTRAINT notifications_type_check
  CHECK (type IN ('comment', 'reaction', 'mention', 'chat_mention', 'new_post'));
