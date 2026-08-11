const taskList     = document.getElementById('taskList');
const progressArc  = document.getElementById('progressArc');
const progressCount= document.getElementById('progressCount');
const progressWrap = document.getElementById('progress');
const widgetEl     = document.getElementById('widget');
const celebrateEl  = document.getElementById('celebrate');
const addInput     = document.getElementById('addInput');

const ARC_LEN = 56.5; // 2π·r, r=9
let tasks = [];
let dragSrcIndex = null;
let prevAllDone = false;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── Appearance ──────────────────────────────────────────────────────────
function hexToRgba(hex, alpha) {
  const h = String(hex).replace('#', '');
  const n = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
  const r = parseInt(n.slice(0, 2), 16) || 0;
  const g = parseInt(n.slice(2, 4), 16) || 0;
  const b = parseInt(n.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function applyAppearance(a) {
  if (!a) return;
  const root = document.documentElement.style;
  root.setProperty('--bg-color',     a.backgroundColor);
  root.setProperty('--bg-rgba',      hexToRgba(a.backgroundColor, a.opacity ?? 0.92));
  root.setProperty('--text-color',   a.textColor);
  root.setProperty('--accent-color', a.accentColor);
  root.setProperty('--dim-color',    a.dimColor);
  root.setProperty('--font-family',  `'${a.fontFamily}', system-ui, sans-serif`);
  root.setProperty('--font-size',    (a.fontSize ?? 13.5) + 'px');
  root.setProperty('--radius',       (a.borderRadius ?? 14) + 'px');
}

// ── Progress + celebration ────────────────────────────────────────────────
function updateProgress() {
  const total = tasks.length;
  const done  = tasks.filter(t => t.done).length;
  const frac  = total ? done / total : 0;
  progressArc.style.strokeDashoffset = String(ARC_LEN * (1 - frac));
  progressCount.textContent = total ? `${done}/${total}` : '';
  progressWrap.style.visibility = total ? 'visible' : 'hidden';

  const allDone = total > 0 && done === total;
  if (allDone && !prevAllDone) celebrate();
  prevAllDone = allDone;
}

function celebrate() {
  celebrateEl.classList.remove('show');
  void celebrateEl.offsetWidth; // restart animation
  celebrateEl.classList.add('show');
  setTimeout(() => celebrateEl.classList.remove('show'), 1700);
  if (reduceMotion) return;
  const rect = widgetEl.getBoundingClientRect();
  for (let i = 0; i < 12; i++) {
    const c = document.createElement('span');
    c.className = 'confetti';
    c.style.left = (rect.width / 2 + (Math.random() * 80 - 40)) + 'px';
    c.style.top  = (rect.height / 2 - 14) + 'px';
    c.style.opacity = '1';
    c.style.background = `var(--accent-color)`;
    c.style.transitionDelay = (Math.random() * 120) + 'ms';
    widgetEl.appendChild(c);
    requestAnimationFrame(() => c.classList.add('go'));
    setTimeout(() => c.remove(), 1100);
  }
}

// ── Rendering ───────────────────────────────────────────────────────────
function renderTasks(taskArray, opts = {}) {
  tasks = taskArray.map(t => ({ priority: 0, ...t }));
  const addedId = opts.addedId;
  taskList.innerHTML = '';

  tasks.forEach((task, index) => {
    const li = document.createElement('li');
    li.className = 'task-item' + (task.done ? ' done' : '');
    li.dataset.id = task.id;
    li.dataset.index = index;
    li.dataset.priority = task.priority || 0;
    li.draggable = true;
    if (task.id === addedId) li.classList.add('added');

    // priority dot — click cycles 0→1→2→3
    const prio = document.createElement('span');
    prio.className = 'task-priority';
    prio.title = 'Priority (click to cycle)';
    prio.addEventListener('click', (e) => { e.stopPropagation(); cyclePriority(task); });

    const num = document.createElement('span');
    num.className = 'task-number';
    num.textContent = (index + 1) + '.';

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

    const text = document.createElement('span');
    text.className = 'task-text';
    text.textContent = task.text;
    text.title = 'Click to edit';
    text.addEventListener('click', () => startEdit(li, text, task));

    const del = document.createElement('button');
    del.className = 'task-delete';
    del.textContent = '✕';
    del.title = 'Delete task';
    del.addEventListener('click', (e) => { e.stopPropagation(); deleteTask(task.id, li); });

    li.append(prio, num, cbWrap, text, del);

    li.addEventListener('dragstart', onDragStart);
    li.addEventListener('dragover',  onDragOver);
    li.addEventListener('dragleave', onDragLeave);
    li.addEventListener('drop',      onDrop);
    li.addEventListener('dragend',   onDragEnd);

    taskList.appendChild(li);
  });

  updateProgress();
}

// ── Actions ───────────────────────────────────────────────────────────────
async function toggleTask(id) {
  renderTasks(await window.api.tasks.toggle(id));
}

async function addTask() {
  const text = addInput.value.trim();
  if (!text) return;
  addInput.value = '';
  const updated = await window.api.tasks.add(text);
  const added = updated.find(t => t.text === text && !t.done);
  renderTasks(updated, { addedId: added ? added.id : undefined });
}

async function deleteTask(id, li) {
  if (li && !reduceMotion) {
    li.classList.add('removing');
    await new Promise(r => setTimeout(r, 150));
  }
  renderTasks(await window.api.tasks.delete(id));
}

async function cyclePriority(task) {
  const next = ((task.priority || 0) + 1) % 4;
  renderTasks(await window.api.tasks.setPriority(task.id, next));
}

// ── Inline editing ──────────────────────────────────────────────────────
function startEdit(li, textEl, task) {
  if (li.classList.contains('done')) return;
  if (li.querySelector('.task-text-input')) return;

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'task-text-input';
  input.value = task.text;
  textEl.replaceWith(input);
  input.focus();
  input.select();

  function save() {
    const newText = input.value.trim() || task.text;
    const idx = tasks.findIndex(t => t.id === task.id);
    if (idx !== -1) tasks[idx].text = newText;
    window.api.tasks.update(tasks);
    const span = document.createElement('span');
    span.className = 'task-text';
    span.textContent = newText;
    span.title = 'Click to edit';
    span.addEventListener('click', () => startEdit(li, span, { ...task, text: newText }));
    input.replaceWith(span);
  }
  input.addEventListener('blur', save);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter')  { e.preventDefault(); input.blur(); }
    if (e.key === 'Escape') { input.value = task.text; input.blur(); }
  });
}

// ── Drag-to-reorder ────────────────────────────────────────────────────────
function onDragStart(e) {
  dragSrcIndex = parseInt(this.dataset.index);
  this.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', String(dragSrcIndex));
}
function onDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  if (parseInt(this.dataset.index) !== dragSrcIndex) this.classList.add('drag-over');
}
function onDragLeave() { this.classList.remove('drag-over'); }
function onDrop(e) {
  e.preventDefault();
  this.classList.remove('drag-over');
  const targetIndex = parseInt(this.dataset.index);
  if (dragSrcIndex === null || dragSrcIndex === targetIndex) return;
  const reordered = [...tasks];
  const [moved] = reordered.splice(dragSrcIndex, 1);
  reordered.splice(targetIndex, 0, moved);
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

// ── Wiring ────────────────────────────────────────────────────────────────
addInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter')  { e.preventDefault(); addTask(); }
  if (e.key === 'Escape') { addInput.value = ''; addInput.blur(); }
});
document.getElementById('btnSettings').addEventListener('click', () => window.api.app?.openSettings?.());
document.getElementById('btnClose').addEventListener('click', () => window.close());

window.api.tasks.onReset((resetTasks) => renderTasks(resetTasks));
window.api.appearance.onChanged((a) => applyAppearance(a));
window.api.app.onShown(() => {
  widgetEl.classList.remove('enter');
  void widgetEl.offsetWidth;
  widgetEl.classList.add('enter');
});

// ── Init ────────────────────────────────────────────────────────────────
(async () => {
  const [appearance, taskData] = await Promise.all([
    window.api.appearance.get(),
    window.api.tasks.get(),
  ]);
  applyAppearance(appearance);
  renderTasks(taskData);
  prevAllDone = tasks.length > 0 && tasks.every(t => t.done);
  if (!reduceMotion) widgetEl.classList.add('enter');
})();
