CREATE TABLE wardrobe_originals (
  item_id TEXT PRIMARY KEY REFERENCES wardrobe_items(id) ON DELETE CASCADE,
  photo BLOB NOT NULL,
  mime TEXT NOT NULL,
  photo_origin TEXT NOT NULL CHECK(photo_origin IN ('own','web','unknown'))
) STRICT;
CREATE TABLE outfit_votes (
  pieces TEXT PRIMARY KEY,
  vote INTEGER NOT NULL CHECK(vote IN (-1,1)),
  at TEXT NOT NULL
) STRICT;
