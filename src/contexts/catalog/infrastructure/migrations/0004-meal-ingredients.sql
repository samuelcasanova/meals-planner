CREATE TABLE meal_ingredients (
  meal_id TEXT NOT NULL REFERENCES meals (id) ON DELETE CASCADE,
  ingredient_id TEXT NOT NULL REFERENCES ingredients (id) ON DELETE RESTRICT,
  position INTEGER NOT NULL,
  PRIMARY KEY (meal_id, ingredient_id)
) STRICT;

CREATE INDEX meal_ingredients_by_ingredient ON meal_ingredients (ingredient_id);
