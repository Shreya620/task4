# Expense Tracker (CRUD app on a database)

A small full-stack app: a browser frontend talks to an Express API, which stores data in a SQLite database file. Data survives a server restart.

## Tech
- Frontend: HTML, CSS, vanilla JavaScript (`public/`)
- API: Node.js + Express (`server.js`)
- Database: SQLite via `better-sqlite3` (`db.js`, creates `expenses.db` on first run)

## Run it
```bash
npm install express better-sqlite3
npm start
```
Open http://localhost:3000

## Schema
Table `expenses`:

| Column     | Type    | Rules                                              |
|------------|---------|----------------------------------------------------|
| id         | INTEGER | Primary key, auto-increment                        |
| title      | TEXT    | Required, 2 to 80 characters                       |
| amount     | REAL    | Required, greater than 0                           |
| category   | TEXT    | One of Food, Travel, Study, Bills, Other           |
| spent_on   | TEXT    | Required, date in YYYY-MM-DD format                |
| note       | TEXT    | Optional, up to 200 characters                     |
| created_at | TEXT    | Set automatically                                  |

## API
| Method | Route               | What it does          |
|--------|---------------------|-----------------------|
| GET    | /api/expenses       | List all expenses     |
| GET    | /api/expenses/:id   | Get one expense       |
| POST   | /api/expenses       | Create an expense     |
| PUT    | /api/expenses/:id   | Update an expense     |
| DELETE | /api/expenses/:id   | Delete an expense     |

## Validation
Input is checked in three places: the browser (quick feedback), the API (returns HTTP 400 with a list of errors), and the database (CHECK constraints). Invalid data is never stored.

## Persistence test
1. Add a few expenses.
2. Stop the server (Ctrl+C) and start it again with `npm start`.
3. Refresh the page. Your expenses are still there.