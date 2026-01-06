-- Set REPLICA IDENTITY FULL on tables that need full row data in DELETE events
-- This allows realtime subscriptions to receive all columns in payload.old

ALTER TABLE comments REPLICA IDENTITY FULL;
ALTER TABLE favorites REPLICA IDENTITY FULL;
