-- Erinnerungen: eigener Bereich neben Aufgaben. alert1/alert2 = Hinweis 1/2 in Minuten vor dem Zeitpunkt (wie Apple Kalender) (Tablette nehmen, Prüfungsanmeldung, Abo kündigen, Retoure abgeben).
CREATE TABLE reminders (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('health','uni','contract','errand')),
  due_date TEXT NOT NULL,
  time TEXT,
  deadline INTEGER NOT NULL DEFAULT 0,
  alert1 INTEGER,
  alert2 INTEGER,
  repeat TEXT NOT NULL DEFAULT 'none' CHECK(repeat IN ('none','daily','weekly','monthly')),
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','done','archived')),
  note TEXT NOT NULL DEFAULT '',
  source TEXT,
  sent TEXT NOT NULL DEFAULT '[]',
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;
CREATE INDEX reminders_due ON reminders(status, due_date);
CREATE UNIQUE INDEX reminders_source ON reminders(source) WHERE source IS NOT NULL;
-- Rückgabefristen werden ab jetzt immer als Erinnerung geführt (in der Bestellung abschaltbar).
UPDATE clothing_orders SET reminder=1;
-- Ort und Weg je Termin: aus dem Kalender übernommen oder selbst gesucht (Name, Adresse, Google-Maps-Link), Startpunkt und Verkehrsmittel.
CREATE TABLE event_places (
  task_id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  lat REAL,
  lon REAL,
  origin TEXT NOT NULL DEFAULT 'home' CHECK(origin IN ('home','work','university','leisure','other')),
  origin_label TEXT,
  origin_lat REAL,
  origin_lon REAL,
  mode TEXT NOT NULL DEFAULT 'transit' CHECK(mode IN ('car','transit','bike','foot')),
  updated_at TEXT NOT NULL
) STRICT;
