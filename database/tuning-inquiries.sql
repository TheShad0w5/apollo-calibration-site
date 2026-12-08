CREATE TABLE IF NOT EXISTS tuning_inquiries (
  id TEXT PRIMARY KEY,
  details TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  notified_at TEXT
);

CREATE INDEX IF NOT EXISTS tuning_inquiries_pending_email
  ON tuning_inquiries (created_at) WHERE notified_at IS NULL;
