const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory todos store
let todos = [
  { id: uuidv4(), text: 'Welcome to your To-Do App! 🎉', completed: true, createdAt: new Date().toISOString() },
  { id: uuidv4(), text: 'Add a new task using the input above', completed: false, createdAt: new Date().toISOString() },
  { id: uuidv4(), text: 'Click a task to mark it complete', completed: false, createdAt: new Date().toISOString() },
];

// ── GET all todos ──────────────────────────────────────────────────────────────
app.get('/api/todos', (req, res) => {
  res.json(todos);
});

// ── POST create a todo ─────────────────────────────────────────────────────────
app.post('/api/todos', (req, res) => {
  const { text } = req.body;
  if (!text || text.trim() === '') {
    return res.status(400).json({ error: 'Todo text is required' });
  }
  const todo = {
    id: uuidv4(),
    text: text.trim(),
    completed: false,
    createdAt: new Date().toISOString(),
  };
  todos.unshift(todo);
  res.status(201).json(todo);
});

// ── PATCH toggle complete ──────────────────────────────────────────────────────
app.patch('/api/todos/:id/toggle', (req, res) => {
  const todo = todos.find(t => t.id === req.params.id);
  if (!todo) return res.status(404).json({ error: 'Todo not found' });
  todo.completed = !todo.completed;
  res.json(todo);
});

// ── PUT update text ────────────────────────────────────────────────────────────
app.put('/api/todos/:id', (req, res) => {
  const { text } = req.body;
  if (!text || text.trim() === '') {
    return res.status(400).json({ error: 'Todo text is required' });
  }
  const todo = todos.find(t => t.id === req.params.id);
  if (!todo) return res.status(404).json({ error: 'Todo not found' });
  todo.text = text.trim();
  res.json(todo);
});

// ── DELETE a todo ──────────────────────────────────────────────────────────────
app.delete('/api/todos/:id', (req, res) => {
  const index = todos.findIndex(t => t.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Todo not found' });
  todos.splice(index, 1);
  res.status(204).send();
});

// ── DELETE completed todos ─────────────────────────────────────────────────────
app.delete('/api/todos/completed/clear', (req, res) => {
  todos = todos.filter(t => !t.completed);
  res.json({ message: 'Cleared completed todos', todos });
});

// Fallback → serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`✅  To-Do server running at http://localhost:${PORT}`);
});
