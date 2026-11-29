CREATE TABLE job_profile (
  id INTEGER PRIMARY KEY CHECK (id=1),
  cv_name TEXT NOT NULL DEFAULT '',
  cv_type TEXT NOT NULL DEFAULT '',
  cv_text TEXT NOT NULL DEFAULT '',
  cv_sections TEXT NOT NULL DEFAULT '{}',
  cv_updated TEXT,
  criteria TEXT NOT NULL DEFAULT '{}',
  revision INTEGER NOT NULL DEFAULT 1
) STRICT;
CREATE TABLE job_listings (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('search','link')),
  created_at TEXT NOT NULL
) STRICT;
CREATE TABLE job_drafts (
  id TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL REFERENCES job_listings(id),
  mode TEXT NOT NULL CHECK (mode IN ('letter','letter_cv')),
  notes TEXT NOT NULL DEFAULT '',
  cover_letter TEXT NOT NULL DEFAULT '',
  cv_adjusted TEXT NOT NULL DEFAULT '',
  facts TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','applied')),
  applied_at TEXT,
  tracker_entry_id TEXT,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;
CREATE INDEX job_drafts_listing ON job_drafts(listing_id);
