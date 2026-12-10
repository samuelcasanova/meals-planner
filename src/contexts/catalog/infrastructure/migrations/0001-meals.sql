CREATE TABLE meals (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_key TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL CHECK (category IN ('green', 'blue', 'red')),
  active INTEGER NOT NULL CHECK (active IN (0, 1))
) STRICT;
