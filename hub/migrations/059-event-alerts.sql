-- Hinweise zu Terminen (wie Hinweis 1/2 im Apple Kalender): Zeitpunkt der Mitteilung je Termin, einmal gesendet.
CREATE TABLE event_alerts (
  task_id TEXT NOT NULL,
  at TEXT NOT NULL,
  minutes INTEGER NOT NULL,
  sent INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (task_id, at)
) STRICT;
CREATE INDEX event_alerts_due ON event_alerts(sent, at);
