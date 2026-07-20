CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS agents (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id),
  agent_id TEXT NOT NULL REFERENCES agents(id),
  goal TEXT NOT NULL,
  plan TEXT,
  status TEXT NOT NULL CHECK(status IN ('running', 'waiting', 'blocked', 'completed', 'failed')),
  started_at TEXT NOT NULL,
  completed_at TEXT,
  last_event_at TEXT NOT NULL,
  event_count INTEGER NOT NULL DEFAULT 0,
  final_summary TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS runs_project_last_event_idx ON runs(project_id, last_event_at DESC);
CREATE INDEX IF NOT EXISTS runs_status_last_event_idx ON runs(status, last_event_at DESC);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES runs(id),
  type TEXT NOT NULL CHECK(type IN ('started', 'checkpoint', 'decision', 'obstacle', 'artifact', 'completed', 'failed')),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('running', 'waiting', 'blocked', 'completed', 'failed')),
  occurred_at TEXT NOT NULL,
  progress_current INTEGER,
  progress_total INTEGER,
  progress_unit TEXT,
  next_action TEXT,
  artifacts_json TEXT NOT NULL DEFAULT '[]',
  metadata_json TEXT NOT NULL DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS events_run_occurred_idx ON events(run_id, occurred_at ASC);
CREATE INDEX IF NOT EXISTS events_occurred_idx ON events(occurred_at DESC);
CREATE INDEX IF NOT EXISTS events_type_idx ON events(type, occurred_at DESC);
