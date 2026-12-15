CREATE TABLE inquiry_wecom_jobs (
  id TEXT PRIMARY KEY NOT NULL,
  inquiry_id INTEGER NOT NULL UNIQUE REFERENCES contact_inquiries(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt_at INTEGER NOT NULL,
  lease_until INTEGER,
  sent_at INTEGER,
  created_at INTEGER NOT NULL,
  last_error TEXT
);
CREATE INDEX inquiry_wecom_jobs_schedule ON inquiry_wecom_jobs(status, next_attempt_at);
