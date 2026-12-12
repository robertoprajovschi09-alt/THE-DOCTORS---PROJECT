-- Same primary key for every retry of the same mission on this passport.
CREATE TABLE IF NOT EXISTS quest_claims (
  passport_hash TEXT NOT NULL,
  quest_id TEXT NOT NULL,
  xp INTEGER NOT NULL CHECK (xp > 0),
  coins INTEGER NOT NULL CHECK (coins >= 0),
  earned_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  PRIMARY KEY (passport_hash, quest_id)
);
