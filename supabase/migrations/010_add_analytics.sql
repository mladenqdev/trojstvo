-- ===========================================
-- ANALYTICS SESSIONS TABLE
-- ===========================================
CREATE TABLE analytics_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  last_heartbeat TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_analytics_sessions_user ON analytics_sessions(user_id);
CREATE INDEX idx_analytics_sessions_started ON analytics_sessions(started_at DESC);

-- ===========================================
-- ANALYTICS EVENTS TABLE
-- ===========================================
CREATE TABLE analytics_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID REFERENCES analytics_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  event_data JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_analytics_events_user ON analytics_events(user_id);
CREATE INDEX idx_analytics_events_type ON analytics_events(event_type);
CREATE INDEX idx_analytics_events_created ON analytics_events(created_at DESC);
CREATE INDEX idx_analytics_events_session ON analytics_events(session_id);

-- ===========================================
-- ROW LEVEL SECURITY
-- ===========================================
ALTER TABLE analytics_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view analytics_sessions" ON analytics_sessions
  FOR SELECT USING (true);
CREATE POLICY "Anyone can insert analytics_sessions" ON analytics_sessions
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update analytics_sessions" ON analytics_sessions
  FOR UPDATE USING (true);

CREATE POLICY "Anyone can view analytics_events" ON analytics_events
  FOR SELECT USING (true);
CREATE POLICY "Anyone can insert analytics_events" ON analytics_events
  FOR INSERT WITH CHECK (true);
