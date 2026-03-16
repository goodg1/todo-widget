const taskList = document.getElementById('taskList');
let tasks = [];
let dragSrcIndex = null;

// ── Rendering ─────────────────────────────────────────────────────────────

function renderTasks(taskArray) {
  tasks = taskArray;
  taskList.innerHTML = '';
  tasks.forEach((task, index) => {
    const li = document.createElement('li');
    li.className = 'task-item' + (task.done ? ' done' : '');
    li.dataset.id = task.id;
    li.dataset.index = index;
    li.draggable = true;

    // Drag handle
    const handle = document.createElement('span');
    handle.className = 'task-drag-handle';
    handle.textContent = '⠿';
    handle.title = 'Drag to reorder';

    // Number
    const num = document.createElement('span');
    num.className = 'task-number';
    num.textContent = (index + 1) + '.';

    // Checkbox
    const cbWrap = document.createElement('label');
    cbWrap.className = 'task-checkbox-wrap';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = task.done;
    const cbBox = document.createElement('span');
    cbBox.className = 'task-checkbox-box';
    cbWrap.appendChild(cb);
    cbWrap.appendChild(cbBox);
    cb.addEventListener('change', () => toggleTask(task.id));

    // Text
    const text = document.createElement('span');
    text.className = 'task-text';
    text.textContent = task.text;
    text.title = 'Click to edit';
    text.addEventListener('click', () => startEdit(li, text, task));

    li.appendChild(handle);
    li.appendChild(num);
    li.appendChild(cbWrap);
    li.appendChild(text);

    // Drag events
    li.addEventListener('dragstart', onDragStart);
    li.addEventListener('dragover',  onDragOver);
    li.addEventListener('dragleave', onDragLeave);
    li.addEventListener('drop',      onDrop);
    li.addEventListener('dragend',   onDragEnd);

    taskList.appendChild(li);
  });
}

// ── Toggle (check/uncheck + sink) ─────────────────────────────────────────

async function toggleTask(id) {
  const updated = await window.api.tasks.toggle(id);
  renderTasks(updated);
}

// ── Inline editing ────────────────────────────────────────────────────────

function startEdit(li, textEl, task) {
  if (li.classList.contains('done')) return; // don't edit completed tasks
  if (li.querySelector('.task-text-input')) return; // already editing

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'task-text-input';
  input.value = task.text;
  textEl.replaceWith(input);
  input.focus();
  input.select();

  function save() {
    const newText = input.value.trim() || task.text;
    task.text = newText;
    const idx = tasks.findIndex(t => t.id === task.id);
    if (idx !== -1) tasks[idx].text = newText;
    window.api.tasks.update(tasks);
    // Restore text span
    const span = document.createElement('span');
    span.className = 'task-text';
    span.textContent = newText;
    span.title = 'Click to edit';
    span.addEventListener('click', () => startEdit(li, span, task));
    input.replaceWith(span);
  }

  input.addEventListener('blur', save);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter')  { e.preventDefault(); input.blur(); }
    if (e.key === 'Escape') { input.value = task.text; input.blur(); }
  });
}

// ── Drag-to-reorder ───────────────────────────────────────────────────────

function onDragStart(e) {
  dragSrcIndex = parseInt(this.dataset.index);
  this.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', dragSrcIndex);
}

function onDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  // Only allow dropping onto undone tasks
  const targetIndex = parseInt(this.dataset.index);
  if (targetIndex !== dragSrcIndex) {
    this.classList.add('drag-over');
  }
}

function onDragLeave() {
  this.classList.remove('drag-over');
}

function onDrop(e) {
  e.preventDefault();
  this.classList.remove('drag-over');
  const targetIndex = parseInt(this.dataset.index);
  if (dragSrcIndex === null || dragSrcIndex === targetIndex) return;

  // Reorder: move dragged item to target position
  const reordered = [...tasks];
  const [moved] = reordered.splice(dragSrcIndex, 1);
  reordered.splice(targetIndex, 0, moved);

  // Re-sink completed tasks to bottom after reorder
  const undone = reordered.filter(t => !t.done);
  const done   = reordered.filter(t =>  t.done);
  const final  = [...undone, ...done];

  window.api.tasks.update(final);
  renderTasks(final);
}

function onDragEnd() {
  this.classList.remove('dragging');
  document.querySelectorAll('.task-item').forEach(el => el.classList.remove('drag-over'));
  dragSrcIndex = null;
}

// ── Midnight reset push ───────────────────────────────────────────────────

window.api.tasks.onReset((resetTasks) => renderTasks(resetTasks));

// ── Close button ──────────────────────────────────────────────────────────

document.getElementById('btnClose').addEventListener('click', () => window.close());

// ── Init ──────────────────────────────────────────────────────────────────

(async () => {
  const taskData = await window.api.tasks.get();
  renderTasks(taskData);
})();
