const API = '/api/expenses';

const form = document.getElementById('expenseForm');
const listEl = document.getElementById('list');
const emptyEl = document.getElementById('empty');
const totalEl = document.getElementById('total');
const errorsEl = document.getElementById('errors');
const formTitle = document.getElementById('formTitle');
const saveBtn = document.getElementById('saveBtn');
const cancelBtn = document.getElementById('cancelBtn');

let expenses = [];
let editingId = null;

const rupees = (n) => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time

// Small helper: talks to the API and throws the server's error list on failure
async function api(url, options) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    throw { errors: (data && data.errors) || ['Request failed (' + res.status + ').'] };
  }
  return data;
}

function showErrors(messages) {
  errorsEl.textContent = '';
  messages.forEach((m) => {
    const li = document.createElement('li');
    li.textContent = m;
    errorsEl.appendChild(li);
  });
}

// Quick check in the browser; the server checks again (never trust the browser alone)
function validateClient(v) {
  const errs = [];
  if (v.title.length < 2 || v.title.length > 80) errs.push('Title must be 2 to 80 characters.');
  if (!(Number(v.amount) > 0)) errs.push('Amount must be greater than 0.');
  if (!v.spent_on) errs.push('Please choose a date.');
  if (v.note.length > 200) errs.push('Note can be at most 200 characters.');
  return errs;
}

function render() {
  listEl.textContent = '';
  emptyEl.hidden = expenses.length > 0;

  let total = 0;
  expenses.forEach((e) => {
    total += e.amount;

    const li = document.createElement('li');
    li.className = 'item';

    const main = document.createElement('div');
    main.className = 'item-main';
    const title = document.createElement('div');
    title.className = 'item-title';
    title.textContent = e.title;
    const meta = document.createElement('div');
    meta.className = 'item-meta';
    meta.textContent = e.category + ' · ' + e.spent_on + (e.note ? ' · ' + e.note : '');
    main.append(title, meta);

    const amount = document.createElement('div');
    amount.className = 'item-amount';
    amount.textContent = rupees(e.amount);

    const actions = document.createElement('div');
    actions.className = 'item-actions';
    const editBtn = document.createElement('button');
    editBtn.className = 'btn small ghost';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => startEdit(e));
    const delBtn = document.createElement('button');
    delBtn.className = 'btn small danger';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => remove(e));
    actions.append(editBtn, delBtn);

    li.append(main, amount, actions);
    listEl.appendChild(li);
  });

  totalEl.textContent = rupees(total);
}

async function load() {
  try {
    expenses = await api(API);
    render();
  } catch (err) {
    showErrors(err.errors || ['Could not reach the server. Is it running?']);
  }
}

function resetForm() {
  editingId = null;
  form.reset();
  form.spent_on.value = today();
  formTitle.textContent = 'Add an expense';
  saveBtn.textContent = 'Add expense';
  cancelBtn.hidden = true;
  showErrors([]);
}

function startEdit(e) {
  editingId = e.id;
  form.title.value = e.title;
  form.amount.value = e.amount;
  form.category.value = e.category;
  form.spent_on.value = e.spent_on;
  form.note.value = e.note;
  formTitle.textContent = 'Edit expense';
  saveBtn.textContent = 'Save changes';
  cancelBtn.hidden = false;
  showErrors([]);
  form.title.focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function remove(e) {
  if (!window.confirm('Delete "' + e.title + '"?')) return;
  try {
    await api(API + '/' + e.id, { method: 'DELETE' });
    if (editingId === e.id) resetForm();
    await load();
  } catch (err) {
    showErrors(err.errors || ['Could not delete.']);
  }
}

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const payload = {
    title: form.title.value.trim(),
    amount: form.amount.value,
    category: form.category.value,
    spent_on: form.spent_on.value,
    note: form.note.value.trim(),
  };

  const problems = validateClient(payload);
  if (problems.length) return showErrors(problems);

  try {
    if (editingId) {
      await api(API + '/' + editingId, { method: 'PUT', body: JSON.stringify(payload) });
    } else {
      await api(API, { method: 'POST', body: JSON.stringify(payload) });
    }
    resetForm();
    await load();
  } catch (err) {
    showErrors(err.errors || ['Could not save. Is the server running?']);
  }
});

cancelBtn.addEventListener('click', resetForm);

resetForm();
load();