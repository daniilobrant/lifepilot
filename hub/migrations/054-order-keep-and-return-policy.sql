-- Behalten für jemand anderen: gebucht, aber nicht im Kleiderschrank.
ALTER TABLE clothing_order_items ADD COLUMN for_other INTEGER NOT NULL DEFAULT 0;
-- Rückgabefrist: Herkunft (mail, policy, user), kurze Erklärung und die in der Mail genannte Rückgabedauer in Tagen.
ALTER TABLE clothing_orders ADD COLUMN deadline_source TEXT;
ALTER TABLE clothing_orders ADD COLUMN deadline_note TEXT;
ALTER TABLE clothing_orders ADD COLUMN return_days INTEGER;
-- Rückgaberegeln je Shop-Domain (aus bekannter Liste oder Websuche nur mit dem Shopnamen).
CREATE TABLE shop_return_policies (
  domain TEXT PRIMARY KEY,
  days INTEGER,
  basis TEXT,
  source TEXT,
  checked_at TEXT NOT NULL
) STRICT;
