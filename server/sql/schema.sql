-- CloudWise schema for Neon Free Postgres (also auto-created on first DB call)

CREATE TABLE IF NOT EXISTS scenarios (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  template_id TEXT,
  workload_json JSONB NOT NULL,
  estimate_json JSONB NOT NULL,
  recommended_service TEXT NOT NULL,
  recommended_deployment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
  ON scenarios (created_at DESC);
