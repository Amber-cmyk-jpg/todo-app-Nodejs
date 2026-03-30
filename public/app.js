const API = '/api/todos';
let todos = [];
let filter = 'all';
let editingId = null;

// ── Fetch & Render ─────────────────────────────────────────────────────────
async function loadTodos() {
  try {
    const res = await fetch(API);
    todos = await res.json();
    render();
  } catch (err) {
    console.error('Failed to load todos:', err);
  }
}

function render() {
  const list = document.getElementById('todo-list');
  const emptyState = document.getElementById('empty-state');
  const footerActions = document.getElementById('footer-actions');

  const filtered = todos.filter(t => {
    if (filter === 'active')    return !t.completed;
    if (filter === 'completed') return t.completed;
    return true;
  });

  // Update stats
  const total     = todos.length;
  const completed = todos.filter(t => t.completed).length;
  const active    = total - completed;

  document.getElementById('stat-total').textContent     = total;
  document.getElementById('stat-active').textContent    = active;
  document.getElementById('stat-completed').textContent = completed;

  // Progress bar
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
  document.getElementById('progress-fill').style.width = pct + '%';
  document.getElementById('progress-text').textContent  = pct + '% complete';

  // Footer
  if (total > 0) {
    footerActions.style.display = 'flex';
    document.getElementById('footer-info').textContent =
      active === 0 ? 'All tasks done 🎉' : `${active} task${active !== 1 ? 's' : ''} left`;
  } else {
    footerActions.style.display = 'none';
  }

  // Empty state
  if (filtered.length === 0) {
    list.innerHTML = '';
    emptyState.style.display = 'block';
    updateEmptyStateMessage();
    return;
  }
  emptyState.style.display = 'none';

  // Build list
  list.innerHTML = filtered.map(todo => buildTodoItem(todo)).join('');

  // Attach events to each item
  filtered.forEach(todo => {
    const item = document.getElementById(`item-${todo.id}`);

    // Checkbox
    item.querySelector('.checkbox').addEventListener('change', () => toggleTodo(todo.id));

    // Delete button
    item.querySelector('.btn-delete').addEventListener('click', () => deleteTodo(todo.id));

    // Edit button
    item.querySelector('.btn-edit').addEventListener('click', () => startEdit(todo.id));

    // Double-click text to edit
    item.querySelector('.todo-text')?.addEventListener('click', () => startEdit(todo.id));
  });
}

function updateEmptyStateMessage() {
  const icon = document.querySelector('.empty-icon');
  const p    = document.querySelector('.empty-state p');
  const span = document.querySelector('.empty-state span');

  if (filter === 'active') {
    icon.textContent = '✅';
    p.textContent = 'No active tasks!';
    span.textContent = "You've completed everything.";
  } else if (filter === 'completed') {
    icon.textContent = '🔲';
    p.textContent = 'Nothing completed yet!';
    span.textContent = 'Start checking off your tasks.';
  } else {
    icon.textContent = '🎯';
    p.textContent = 'No tasks here!';
    span.textContent = 'Add a new task to get started.';
  }
}

function buildTodoItem(todo) {
  const date = formatDate(todo.createdAt);
  const isEditing = editingId === todo.id;

  return `
    <li class="todo-item${todo.completed ? ' completed' : ''}" id="item-${todo.id}">
      <div class="checkbox-wrapper">
        <input type="checkbox" class="checkbox" ${todo.completed ? 'checked' : ''} />
      </div>

      ${isEditing
        ? `<input
              class="todo-edit-input"
              id="edit-input-${todo.id}"
              value="${escapeHtml(todo.text)}"
              maxlength="120"
            />`
        : `<span class="todo-text">${escapeHtml(todo.text)}</span>`
      }

      <span class="todo-date">${date}</span>

      <div class="item-actions">
        ${isEditing
          ? `<button class="action-btn edit btn-edit" title="Save (Enter)">
               <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                 <polyline points="20 6 9 17 4 12"></polyline>
               </svg>
             </button>`
          : `<button class="action-btn edit btn-edit" title="Edit">
               <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                 <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                 <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
               </svg>
             </button>`
        }
        <button class="action-btn delete btn-delete" title="Delete">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6l-1 14H6L5 6"></path>
            <path d="M10 11v6M14 11v6"></path>
            <path d="M9 6V4h6v2"></path>
          </svg>
        </button>
      </div>
    </li>
  `;
}

// ── CRUD Operations ────────────────────────────────────────────────────────
async function addTodo(text) {
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) return;
    const todo = await res.json();
    todos.unshift(todo);
    render();
  } catch (err) { console.error(err); }
}

async function toggleTodo(id) {
  try {
    const res = await fetch(`${API}/${id}/toggle`, { method: 'PATCH' });
    const updated = await res.json();
    todos = todos.map(t => t.id === id ? updated : t);
    render();
  } catch (err) { console.error(err); }
}

async function deleteTodo(id) {
  const item = document.getElementById(`item-${id}`);
  item?.classList.add('removing');
  await new Promise(r => setTimeout(r, 280));
  try {
    await fetch(`${API}/${id}`, { method: 'DELETE' });
    todos = todos.filter(t => t.id !== id);
    if (editingId === id) editingId = null;
    render();
  } catch (err) { console.error(err); }
}

function startEdit(id) {
  if (editingId === id) {
    saveEdit(id);
    return;
  }
  editingId = id;
  render();
  // Focus the edit input
  setTimeout(() => {
    const input = document.getElementById(`edit-input-${id}`);
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') saveEdit(id);
        if (e.key === 'Escape') { editingId = null; render(); }
      });
    }
  }, 10);
}

async function saveEdit(id) {
  const input = document.getElementById(`edit-input-${id}`);
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;

  try {
    const res = await fetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    const updated = await res.json();
    todos = todos.map(t => t.id === id ? updated : t);
    editingId = null;
    render();
  } catch (err) { console.error(err); }
}

async function clearCompleted() {
  try {
    const res = await fetch(`${API}/completed/clear`, { method: 'DELETE' });
    const data = await res.json();
    todos = data.todos;
    render();
  } catch (err) { console.error(err); }
}

// ── Helpers ────────────────────────────────────────────────────────────────
function formatDate(iso) {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now - d;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1)  return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24)   return `${diffH}h ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ── Event Listeners ────────────────────────────────────────────────────────
document.getElementById('add-btn').addEventListener('click', () => {
  const input = document.getElementById('todo-input');
  const text = input.value.trim();
  if (text) { addTodo(text); input.value = ''; }
});

document.getElementById('todo-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const text = e.target.value.trim();
    if (text) { addTodo(text); e.target.value = ''; }
  }
});

document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    filter = tab.dataset.filter;
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    render();
  });
});

document.getElementById('clear-btn').addEventListener('click', clearCompleted);

// ── Init ───────────────────────────────────────────────────────────────────
loadTodos();
