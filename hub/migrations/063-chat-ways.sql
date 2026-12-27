-- Ort und Weg zu Terminen aus dem Pilot-Chat: gefundener Ort, Verkehrsmittel und Verbindung je Antwort.
-- Koordinaten stehen nur hier, nicht im Ergebnis, und gehen deshalb nie an ein Modell.
CREATE TABLE chat_ways (
  run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  turn INTEGER NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (run_id, turn)
) STRICT;
