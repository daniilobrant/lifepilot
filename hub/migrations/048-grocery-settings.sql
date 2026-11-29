CREATE TABLE grocery_settings (
  id INTEGER PRIMARY KEY CHECK (id=1),
  details TEXT NOT NULL DEFAULT '{}',
  revision INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
