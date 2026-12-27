-- Urlaubsplaner: Bilder (Wikimedia), alle Sehenswürdigkeiten, eigene Sätze, Dokumente und erkannte Buchungsmails.
CREATE TABLE travel_pictures (id TEXT PRIMARY KEY, title TEXT NOT NULL DEFAULT '', page TEXT NOT NULL DEFAULT '', author TEXT NOT NULL DEFAULT '',
  license TEXT NOT NULL DEFAULT '', license_url TEXT NOT NULL DEFAULT '', photo BLOB, fetched TEXT NOT NULL) STRICT;
CREATE TABLE trip_sights (trip_id TEXT PRIMARY KEY, data TEXT NOT NULL, updated TEXT NOT NULL) STRICT;
CREATE TABLE trip_phrases (id TEXT PRIMARY KEY, trip_id TEXT NOT NULL, category TEXT NOT NULL, german TEXT NOT NULL, original TEXT NOT NULL,
  pronunciation TEXT NOT NULL DEFAULT '', created TEXT NOT NULL) STRICT;
CREATE INDEX trip_phrases_trip ON trip_phrases(trip_id);
CREATE TABLE trip_documents (id TEXT PRIMARY KEY, trip_id TEXT NOT NULL, booking_id TEXT NOT NULL DEFAULT '', name TEXT NOT NULL, type TEXT NOT NULL,
  size INTEGER NOT NULL, data BLOB NOT NULL, created TEXT NOT NULL) STRICT;
CREATE INDEX trip_documents_trip ON trip_documents(trip_id);
CREATE TABLE trip_mail_bookings (id TEXT PRIMARY KEY, source_key TEXT NOT NULL UNIQUE, data TEXT NOT NULL, trip_id TEXT, booking_id TEXT,
  state TEXT NOT NULL CHECK (state IN ('open','added','dismissed')), created TEXT NOT NULL) STRICT;
CREATE TABLE trip_mail_searches (trip_id TEXT PRIMARY KEY, searched TEXT NOT NULL) STRICT;
