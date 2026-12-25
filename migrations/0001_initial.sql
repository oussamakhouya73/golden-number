-- Baseline schema mirrored from the existing production D1 database.
-- CREATE TABLE IF NOT EXISTS makes this safe to apply to the current DB.
-- The existing root invitation row is intentionally NOT recreated here.
-- Do not delete or replace production rows.

CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  code TEXT UNIQUE,
  invited_by INTEGER,
  phone TEXT UNIQUE,
  phone_at INTEGER,
  ip_hash TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS attempts (
  key TEXT NOT NULL,
  ts INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  expires INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_members_invited_by ON members(invited_by);
CREATE INDEX IF NOT EXISTS idx_attempts_key_ts ON attempts(key, ts);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at);
