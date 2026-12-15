CREATE TABLE week_menus (
  week TEXT PRIMARY KEY,
  status TEXT NOT NULL
) STRICT;

CREATE TABLE week_menu_slots (
  week TEXT NOT NULL REFERENCES week_menus (week),
  date TEXT NOT NULL,
  mealtime TEXT NOT NULL,
  meal_id TEXT,
  pinned INTEGER NOT NULL CHECK (pinned IN (0, 1)),
  empty INTEGER NOT NULL CHECK (empty IN (0, 1)),
  PRIMARY KEY (week, date, mealtime),
  CHECK (pinned = 0 OR meal_id IS NOT NULL),
  CHECK (empty = 0 OR meal_id IS NULL)
) STRICT;

CREATE UNIQUE INDEX week_menu_slots_meal ON week_menu_slots (week, meal_id);
