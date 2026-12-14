BEGIN IMMEDIATE;
CREATE TABLE IF NOT EXISTS members (
 id TEXT PRIMARY KEY, email TEXT UNIQUE COLLATE NOCASE NOT NULL, name TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('admin','mis','success','manager','client')),
 client TEXT NOT NULL DEFAULT '', active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
 auth_id TEXT UNIQUE,
 CHECK((role='client' AND length(client)>0) OR (role<>'client' AND client=''))
);
CREATE TABLE IF NOT EXISTS campaigns (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, client TEXT NOT NULL, channel TEXT NOT NULL,
 target INTEGER NOT NULL CHECK(target>0), delivered INTEGER NOT NULL DEFAULT 0 CHECK(delivered BETWEEN 0 AND target),
 status TEXT NOT NULL CHECK(status IN ('Scheduled','Live','Paused','Completed')),
 starts TEXT NOT NULL, ends TEXT NOT NULL CHECK(ends>=starts), notes TEXT NOT NULL DEFAULT '',
 creator TEXT REFERENCES members(id), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS documents (
 id TEXT PRIMARY KEY, campaign TEXT NOT NULL REFERENCES campaigns(id), qty INTEGER NOT NULL CHECK(qty>0),
 cents INTEGER NOT NULL CHECK(cents>0), issued TEXT NOT NULL, due TEXT NOT NULL CHECK(due>=issued),
 notes TEXT NOT NULL DEFAULT '', status TEXT NOT NULL CHECK(status IN ('Issued','Outstanding','Paid')),
 creator TEXT REFERENCES members(id), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS deliveries (
 campaign TEXT REFERENCES campaigns(id), date TEXT NOT NULL, leads INTEGER NOT NULL CHECK(leads>0),
 creator TEXT REFERENCES members(id)
);
CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY CHECK(id=1),period INTEGER NOT NULL,access TEXT NOT NULL);
INSERT OR IGNORE INTO settings VALUES(1,30,'{"client":["invoices","orders"],"mis":[],"success":["invoices","orders"],"manager":[]}');
CREATE INDEX IF NOT EXISTS campaign_client ON campaigns(client);
CREATE INDEX IF NOT EXISTS campaign_docs ON documents(campaign);
CREATE INDEX IF NOT EXISTS campaign_delivery ON deliveries(campaign,date);
PRAGMA user_version=1;
COMMIT;
