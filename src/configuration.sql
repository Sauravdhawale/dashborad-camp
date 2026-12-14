CREATE TABLE configuration (
 id INTEGER PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL COLLATE NOCASE,
 body TEXT NOT NULL DEFAULT '', active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
 UNIQUE(kind,name)
);
INSERT INTO configuration(kind,name) VALUES
 ('channel','Content syndication'),('channel','Webinar'),('channel','ABM'),('channel','Email marketing'),('channel','Telemarketing'),('channel','Other'),
 ('qualification','Single Touch'),('qualification','Double Touch'),('qualification','MQL'),('qualification','HQL'),('qualification','BANT'),('qualification','Other'),
 ('pacing','Evenly'),('pacing','Front-loaded'),('pacing','Back-loaded'),('pacing','As soon as possible'),('pacing','Custom');
INSERT OR IGNORE INTO configuration(kind,name) SELECT 'client',client FROM campaigns UNION SELECT 'client',client FROM members WHERE client<>'';
INSERT OR IGNORE INTO configuration(kind,name) SELECT 'channel',channel FROM campaigns;
INSERT OR IGNORE INTO configuration(kind,name) SELECT 'qualification',qualification FROM briefs WHERE qualification<>'';
INSERT OR IGNORE INTO configuration(kind,name) SELECT 'pacing',pacing FROM briefs WHERE pacing<>'';
INSERT INTO configuration(kind,name,body) VALUES
 ('guides','Getting started','Use Dashboard to review delivery totals. Open Campaigns and select a campaign name to see its allocation, status and lead counts. Your role determines which billing documents and actions are available.'),
 ('templates','Campaign progress update','Hello [Name],

We have delivered [Delivered] of [Target] leads for [Campaign]. You can view the latest figures in the Arkentech campaign portal.

Arkentech Solutions');
CREATE TABLE audit_log (
 id INTEGER PRIMARY KEY, happened TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, actor TEXT NOT NULL, event TEXT NOT NULL, detail TEXT NOT NULL
);
PRAGMA user_version=3;
