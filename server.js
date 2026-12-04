// =============================================================
//  Task Manager - Application Server (Node.js + Express + SQLite)
// =============================================================
//  Layers:  Browser (HTML/JS)  ->  Express REST API  ->  SQLite DB
// =============================================================
const express = require('express');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DB_FILE = process.env.DB_FILE || 'data.db';
const JWT_SECRET = process.env.JWT_SECRET || 'cse731-secret';

// ---------- Database setup ----------
const db = new Database(DB_FILE);
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    name     TEXT NOT NULL,
    email    TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS tasks (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL,
    title       TEXT NOT NULL,
    description TEXT,
    status      TEXT NOT NULL DEFAULT 'pending',
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---------- Auth middleware: checks the JWT token ----------
function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Login required' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
}

// ---------- User registration ----------
app.post('/api/register', (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: 'Name is required' });
  if (!email || !EMAIL_REGEX.test(email)) return res.status(400).json({ error: 'Valid email is required' });
  if (!password || password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });

  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) return res.status(409).json({ error: 'Email already registered' });

  const hash = bcrypt.hashSync(password, 8);
  const info = db.prepare('INSERT INTO users (name, email, password) VALUES (?, ?, ?)').run(name.trim(), email, hash);
  res.status(201).json({ id: info.lastInsertRowid, name: name.trim(), email });
});

// ---------- Login ----------
app.post('/api/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email || '');
  if (!user || !bcrypt.compareSync(password || '', user.password)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const token = jwt.sign({ id: user.id, name: user.name }, JWT_SECRET, { expiresIn: '1h' });
  res.json({ token, name: user.name });
});

// ---------- Tasks (all require login) ----------
app.get('/api/tasks', auth, (req, res) => {
  const tasks = db.prepare('SELECT * FROM tasks WHERE user_id = ? ORDER BY id').all(req.user.id);
  res.json(tasks);
});

app.post('/api/tasks', auth, (req, res) => {
  const { title, description } = req.body || {};
  if (!title || !title.trim()) return res.status(400).json({ error: 'Title is required' });
  // NOTE: the UI limits title to 100 characters, but the server does NOT
  // check the length. This is the bug found by our bypass test (BUG-01).
  const info = db.prepare('INSERT INTO tasks (user_id, title, description) VALUES (?, ?, ?)')
    .run(req.user.id, title.trim(), description || '');
  res.status(201).json(db.prepare('SELECT * FROM tasks WHERE id = ?').get(info.lastInsertRowid));
});

app.put('/api/tasks/:id', auth, (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const title = req.body.title !== undefined ? req.body.title : task.title;
  const description = req.body.description !== undefined ? req.body.description : task.description;
  const status = req.body.status !== undefined ? req.body.status : task.status;
  if (!title || !title.trim()) return res.status(400).json({ error: 'Title is required' });
  if (!['pending', 'done'].includes(status)) return res.status(400).json({ error: 'Invalid status' });

  db.prepare('UPDATE tasks SET title = ?, description = ?, status = ? WHERE id = ?')
    .run(title.trim(), description, status, task.id);
  res.json(db.prepare('SELECT * FROM tasks WHERE id = ?').get(task.id));
});

app.delete('/api/tasks/:id', auth, (req, res) => {
  const info = db.prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Task not found' });
  res.json({ message: 'Task deleted' });
});

app.listen(PORT, () => console.log(`Task Manager running at http://localhost:${PORT}`));
