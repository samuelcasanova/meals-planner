CREATE TABLE meals_new (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_key TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  active INTEGER NOT NULL CHECK (active IN (0, 1)),
  mealtimes TEXT NOT NULL,
  weekdays TEXT NOT NULL,
  season TEXT NOT NULL,
  repeat_gap INTEGER NOT NULL
) STRICT;

-- One-off backfill with the placement defaults of this release; new rows always get their placement from the domain.
INSERT INTO meals_new (id, name, name_key, category, active, mealtimes, weekdays, season, repeat_gap)
SELECT
  id, name, name_key, category, active,
  '["lunch","dinner"]',
  '["monday","tuesday","wednesday","thursday","friday","saturday","sunday"]',
  '[]',
  2
FROM meals;

DROP TABLE meals;

ALTER TABLE meals_new RENAME TO meals;
