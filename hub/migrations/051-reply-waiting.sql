-- Mails, die auf deine Antwort warten (lokal; Text nur der neuesten Nachricht).
CREATE TABLE IF NOT EXISTS reply_waiting (
  id TEXT PRIMARY KEY,
  source_key TEXT NOT NULL UNIQUE,
  account TEXT NOT NULL,
  mail_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  sender TEXT NOT NULL,
  excerpt TEXT NOT NULL,
  received_at TEXT,
  state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','done','dismissed')),
  suggestions TEXT,
  created_at TEXT NOT NULL,
  decided_at TEXT
);
CREATE INDEX IF NOT EXISTS reply_waiting_state ON reply_waiting(state, received_at);
