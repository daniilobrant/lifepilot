-- Aus Google und dem Mac-Kalender übernommene Termine: Quelle, zugehöriger LifePilot-Termin und letzter Stand (Änderungen gehen nie zurück).
CREATE TABLE calendar_imports (
  key TEXT PRIMARY KEY,
  task_id TEXT NOT NULL,
  fingerprint TEXT NOT NULL,
  revision INTEGER NOT NULL,
  at TEXT,
  ends_at TEXT,
  state TEXT NOT NULL CHECK(state IN ('active','own','removed')),
  location TEXT,
  seen_at TEXT NOT NULL
) STRICT;
CREATE INDEX calendar_imports_task ON calendar_imports(task_id);
