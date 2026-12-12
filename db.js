const Database = require('better-sqlite3');
const path = require('path');

// The database lives in a file, so data survives a server restart.
const db = new Database(path.join(__dirname, 'expenses.db'));

// Schema: the database itself refuses bad data (CHECK constraints),
// even if someone bypasses the frontend or the API.
db.exec(`
  CREATE TABLE IF NOT EXISTS expenses (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT    NOT NULL CHECK (length(title) BETWEEN 2 AND 80),
    amount     REAL    NOT NULL CHECK (amount > 0),
    category   TEXT    NOT NULL CHECK (category IN ('Food','Travel','Study','Bills','Other')),
    spent_on   TEXT    NOT NULL CHECK (spent_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
    note       TEXT    NOT NULL DEFAULT '' CHECK (length(note) <= 200),
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_expenses_spent_on ON expenses (spent_on);
`);

module.exports = db;