CREATE TABLE week_needs_meals (
  week TEXT NOT NULL,
  meal_id TEXT NOT NULL,
  ingredient_ids TEXT NOT NULL,
  cleared INTEGER NOT NULL CHECK (cleared IN (0, 1)),
  PRIMARY KEY (week, meal_id)
) STRICT;
