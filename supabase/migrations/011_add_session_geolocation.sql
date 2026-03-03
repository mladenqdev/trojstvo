-- Add geolocation columns to analytics_sessions
ALTER TABLE analytics_sessions
  ADD COLUMN ip TEXT,
  ADD COLUMN city TEXT,
  ADD COLUMN country TEXT,
  ADD COLUMN region TEXT;
