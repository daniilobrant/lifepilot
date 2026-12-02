CREATE TABLE planning_settings (
  id INTEGER PRIMARY KEY CHECK (id=1),
  details TEXT NOT NULL DEFAULT '{}',
  revision INTEGER NOT NULL DEFAULT 1
);
