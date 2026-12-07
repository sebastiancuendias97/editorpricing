CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT, message TEXT NOT NULL, email TEXT, lang TEXT, page TEXT, country TEXT, created_at TEXT
);
