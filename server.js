const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const CATEGORIES = ['Food', 'Travel', 'Study', 'Bills', 'Other'];

app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Validation (runs before anything is stored) ----------
function validate(body) {
  const errors = [];
  const b = body || {};

  const title = typeof b.title === 'string' ? b.title.trim() : '';
  if (title.length < 2 || title.length > 80) {
    errors.push('Title must be 2 to 80 characters.');
  }

  const amount = Number(b.amount);
  if (b.amount === '' || b.amount == null || !Number.isFinite(amount) || amount <= 0 || amount > 10000000) {
    errors.push('Amount must be a number greater than 0 and at most 1,00,00,000.');
  }

  const category = b.category;
  if (!CATEGORIES.includes(category)) {
    errors.push('Category must be one of: ' + CATEGORIES.join(', ') + '.');
  }

  const date = typeof b.spent_on === 'string' ? b.spent_on : '';
  const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date));
  if (!dateOk) {
    errors.push('Date must be a valid date (YYYY-MM-DD).');
  }

  const note = typeof b.note === 'string' ? b.note.trim() : '';
  if (note.length > 200) {
    errors.push('Note can be at most 200 characters.');
  }

  return {
    errors,
    value: { title, amount: Math.round(amount * 100) / 100, category, spent_on: date, note },
  };
}

function parseId(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ errors: ['Invalid id.'] });
    return null;
  }
  return id;
}

// ---------- CRUD routes ----------

// READ all
app.get('/api/expenses', (req, res) => {
  const rows = db.prepare('SELECT * FROM expenses ORDER BY spent_on DESC, id DESC').all();
  res.json(rows);
});

// READ one
app.get('/api/expenses/:id', (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  const row = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ errors: ['Expense not found.'] });
  res.json(row);
});

// CREATE
app.post('/api/expenses', (req, res) => {
  const { errors, value } = validate(req.body);
  if (errors.length) return res.status(400).json({ errors });

  const info = db
    .prepare('INSERT INTO expenses (title, amount, category, spent_on, note) VALUES (@title, @amount, @category, @spent_on, @note)')
    .run(value);
  const row = db.prepare('SELECT * FROM expenses WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(row);
});

// UPDATE
app.put('/api/expenses/:id', (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  const { errors, value } = validate(req.body);
  if (errors.length) return res.status(400).json({ errors });

  const info = db
    .prepare('UPDATE expenses SET title=@title, amount=@amount, category=@category, spent_on=@spent_on, note=@note WHERE id=@id')
    .run({ ...value, id });
  if (info.changes === 0) return res.status(404).json({ errors: ['Expense not found.'] });
  res.json(db.prepare('SELECT * FROM expenses WHERE id = ?').get(id));
});

// DELETE
app.delete('/api/expenses/:id', (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  const info = db.prepare('DELETE FROM expenses WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ errors: ['Expense not found.'] });
  res.status(204).end();
});

// Bad JSON or other errors
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ errors: ['Request body is not valid JSON.'] });
  }
  console.error(err);
  res.status(500).json({ errors: ['Something went wrong on the server.'] });
});

app.listen(PORT, () => {
  console.log('Server running at http://localhost:' + PORT);
});