CREATE TABLE IF NOT EXISTS briefs (
 campaign TEXT PRIMARY KEY REFERENCES campaigns(id) ON DELETE CASCADE,
 po TEXT NOT NULL, asset TEXT NOT NULL, cpl INTEGER NOT NULL, qualification TEXT NOT NULL, pacing TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS uploads (
 id TEXT PRIMARY KEY, campaign TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
 kind TEXT NOT NULL, filename TEXT NOT NULL, content BLOB NOT NULL,
 creator TEXT REFERENCES members(id), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 accepted INTEGER NOT NULL DEFAULT 0, invalid INTEGER NOT NULL DEFAULT 0, pending INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS upload_campaign ON uploads(campaign,kind);
CREATE TABLE IF NOT EXISTS lead_keys (
 campaign TEXT REFERENCES campaigns(id), email_hash TEXT, batch TEXT REFERENCES uploads(id),
 PRIMARY KEY(campaign,email_hash)
);
CREATE INDEX IF NOT EXISTS batch_emails ON lead_keys(batch);
PRAGMA user_version=2;
