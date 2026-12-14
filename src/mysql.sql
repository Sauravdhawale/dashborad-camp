CREATE TABLE IF NOT EXISTS members (
 id VARCHAR(64) PRIMARY KEY, rowid BIGINT AUTO_INCREMENT UNIQUE,
 email VARCHAR(254) COLLATE utf8mb4_unicode_ci NOT NULL UNIQUE, name VARCHAR(120) NOT NULL,
 role ENUM('admin','mis','success','manager','client') NOT NULL,
 client VARCHAR(100) NOT NULL DEFAULT '', active TINYINT NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
 auth_id VARCHAR(64) UNIQUE,
 CHECK((role='client' AND length(client)>0) OR (role<>'client' AND client=''))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS campaigns (
 id VARCHAR(64) PRIMARY KEY, rowid BIGINT AUTO_INCREMENT UNIQUE, name VARCHAR(120) NOT NULL,
 client VARCHAR(100) NOT NULL, channel VARCHAR(60) NOT NULL,
 target INT NOT NULL CHECK(target>0), delivered INT NOT NULL DEFAULT 0,
 status ENUM('Scheduled','Live','Paused','Completed') NOT NULL, starts DATE NOT NULL, ends DATE NOT NULL,
 notes TEXT NOT NULL, creator VARCHAR(64), created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(creator) REFERENCES members(id), INDEX(client), CHECK(ends>=starts), CHECK(delivered BETWEEN 0 AND target)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS documents (
 id VARCHAR(64) PRIMARY KEY, rowid BIGINT AUTO_INCREMENT UNIQUE, campaign VARCHAR(64) NOT NULL,
 qty INT NOT NULL CHECK(qty>0), cents BIGINT NOT NULL CHECK(cents>0), issued DATE NOT NULL, due DATE NOT NULL,
 notes TEXT NOT NULL, status ENUM('Issued','Outstanding','Paid') NOT NULL, creator VARCHAR(64),
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, CHECK(due>=issued),
 FOREIGN KEY(campaign) REFERENCES campaigns(id), FOREIGN KEY(creator) REFERENCES members(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS deliveries (
 campaign VARCHAR(64) NOT NULL, date DATE NOT NULL, leads INT NOT NULL CHECK(leads>0), creator VARCHAR(64),
 INDEX(campaign,date), FOREIGN KEY(campaign) REFERENCES campaigns(id), FOREIGN KEY(creator) REFERENCES members(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS settings (
 id INT PRIMARY KEY CHECK(id=1), period INT NOT NULL, access TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS briefs (
 campaign VARCHAR(64) PRIMARY KEY, po VARCHAR(80) NOT NULL, asset TEXT NOT NULL,
 cpl INT NOT NULL, qualification VARCHAR(60) NOT NULL, pacing VARCHAR(60) NOT NULL,
 FOREIGN KEY(campaign) REFERENCES campaigns(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS uploads (
 id VARCHAR(64) PRIMARY KEY, rowid BIGINT AUTO_INCREMENT UNIQUE, campaign VARCHAR(64) NOT NULL,
 kind VARCHAR(32) NOT NULL, filename VARCHAR(220) NOT NULL, content MEDIUMBLOB NOT NULL,
 creator VARCHAR(64), created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 accepted INT NOT NULL DEFAULT 0, invalid INT NOT NULL DEFAULT 0, pending INT NOT NULL DEFAULT 0,
 INDEX(campaign,kind), FOREIGN KEY(campaign) REFERENCES campaigns(id) ON DELETE CASCADE,
 FOREIGN KEY(creator) REFERENCES members(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS lead_keys (
 campaign VARCHAR(64) NOT NULL, email_hash VARCHAR(64) NOT NULL, batch VARCHAR(64) NOT NULL,
 PRIMARY KEY(campaign,email_hash), FOREIGN KEY(campaign) REFERENCES campaigns(id), FOREIGN KEY(batch) REFERENCES uploads(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS configuration (
 id INT AUTO_INCREMENT PRIMARY KEY, kind VARCHAR(32) NOT NULL,
 name VARCHAR(120) COLLATE utf8mb4_unicode_ci NOT NULL, body TEXT NOT NULL DEFAULT (''),
 active TINYINT NOT NULL DEFAULT 1 CHECK(active IN (0,1)), UNIQUE(kind,name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS audit_log (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, happened DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 actor VARCHAR(254) NOT NULL, event VARCHAR(80) NOT NULL, detail TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS portal_schema (version INT PRIMARY KEY) ENGINE=InnoDB;
INSERT IGNORE INTO settings VALUES(1,30,'{"client":["invoices","orders"],"mis":[],"success":["invoices","orders"],"manager":[]}');
INSERT IGNORE INTO configuration(kind,name) VALUES
 ('channel','Content syndication'),('channel','Webinar'),('channel','ABM'),('channel','Email marketing'),('channel','Telemarketing'),('channel','Other'),
 ('qualification','Single Touch'),('qualification','Double Touch'),('qualification','MQL'),('qualification','HQL'),('qualification','BANT'),('qualification','Other'),
 ('pacing','Evenly'),('pacing','Front-loaded'),('pacing','Back-loaded'),('pacing','As soon as possible'),('pacing','Custom');
INSERT IGNORE INTO configuration(kind,name,body) VALUES
 ('guides','Getting started','Use Dashboard to review delivery totals. Open Campaigns and select a campaign name to see its allocation, status and lead counts. Your role determines which billing documents and actions are available.'),
 ('templates','Campaign progress update','Hello [Name],

We have delivered [Delivered] of [Target] leads for [Campaign]. You can view the latest figures in the Arkentech campaign portal.

Arkentech Solutions');
INSERT IGNORE INTO portal_schema VALUES(1);
