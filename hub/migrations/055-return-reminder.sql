-- Rückgabefrist im Kalender: drei Tage vorher ein Termin „Retoure abgeben“ samt Mitteilung ans iPhone.
ALTER TABLE clothing_orders ADD COLUMN reminder INTEGER NOT NULL DEFAULT 0;
ALTER TABLE clothing_orders ADD COLUMN reminder_task TEXT;
ALTER TABLE clothing_orders ADD COLUMN reminder_sent TEXT;
