-- Antworten des Pilot-Chats, die der Hub ohne Modell gibt: Anzeige, vorbereitete Änderungen und ob der Austausch privat bleibt.
CREATE TABLE chat_local (
  run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  turn INTEGER NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (run_id, turn)
) STRICT;
-- Stand vor einer übernommenen Änderung aus dem Chat, damit „Mach das rückgängig“ funktioniert (höchstens 20, bleibt lokal).
CREATE TABLE chat_undo (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL,
  title TEXT NOT NULL,
  data TEXT NOT NULL,
  at TEXT NOT NULL,
  undone INTEGER NOT NULL DEFAULT 0
) STRICT;
