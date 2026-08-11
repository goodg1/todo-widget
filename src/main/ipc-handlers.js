const { ipcMain } = require('electron');
const crypto = require('node:crypto');
const store = require('./store');
const { SKINS, getSkin, skinToTodoAppearance } = require('../shared/skins');

function registerHandlers(ctx) {
  const widget = () => ctx.getWidgetWin();
  const settings = () => ctx.getSettingsWin();

  const sendAll = (channel, payload) => {
    const w = widget();
    const s = settings();
    if (w && !w.isDestroyed()) w.webContents.send(channel, payload);
    if (s && !s.isDestroyed()) s.webContents.send(channel, payload);
  };

  // Keep completed tasks sunk to the bottom, order preserved within groups.
  const sink = (tasks) => {
    const undone = tasks.filter(t => !t.done);
    const done   = tasks.filter(t =>  t.done);
    return [...undone, ...done];
  };

  // ── Tasks ────────────────────────────────────────────────────────────────
  ipcMain.handle('tasks:get', () => store.get('tasks'));

  ipcMain.handle('tasks:update', (_, tasks) => {
    store.set('tasks', tasks);
    return tasks;
  });

  ipcMain.handle('tasks:add', (_, { text }) => {
    const clean = String(text || '').trim();
    if (!clean) return store.get('tasks');
    const tasks = store.get('tasks');
    const task = { id: crypto.randomUUID(), text: clean, done: false, priority: 0 };
    const next = sink([...tasks, task]);
    store.set('tasks', next);
    return next;
  });

  ipcMain.handle('tasks:delete', (_, { id }) => {
    const next = store.get('tasks').filter(t => t.id !== id);
    store.set('tasks', next);
    return next;
  });

  ipcMain.handle('tasks:toggle', (_, { id }) => {
    const tasks = store.get('tasks');
    const idx = tasks.findIndex(t => t.id === id);
    if (idx === -1) return tasks;
    tasks[idx] = { ...tasks[idx], done: !tasks[idx].done };
    const next = sink(tasks);
    store.set('tasks', next);
    return next;
  });

  ipcMain.handle('tasks:setPriority', (_, { id, priority }) => {
    const tasks = store.get('tasks');
    const idx = tasks.findIndex(t => t.id === id);
    if (idx === -1) return tasks;
    tasks[idx] = { ...tasks[idx], priority: ((priority % 4) + 4) % 4 };
    store.set('tasks', tasks);
    return tasks;
  });

  // ── Skins & appearance ────────────────────────────────────────────────────
  ipcMain.handle('skins:getAll', () => ({ skins: SKINS, activeId: store.get('skinId') }));

  ipcMain.handle('skins:apply', (_, { id }) => {
    const skin = getSkin(id);
    const appearance = skinToTodoAppearance(skin);
    store.set('skinId', skin.id);
    store.set('appearance', appearance);
    sendAll('appearance:changed', appearance);
    return { skinId: skin.id, appearance };
  });

  ipcMain.handle('appearance:get', () => store.get('appearance'));

  ipcMain.handle('appearance:set', (_, appearance) => {
    store.set('appearance', appearance);
    store.set('skinId', 'custom');
    sendAll('appearance:changed', appearance);
  });

  // ── Settings ──────────────────────────────────────────────────────────────
  ipcMain.handle('settings:get', () => ({
    alwaysOnTop: store.get('alwaysOnTop'),
    openAtLogin: store.get('openAtLogin'),
    acrylic: store.get('acrylic'),
    carryOverMode: store.get('carryOverMode'),
    skinId: store.get('skinId'),
  }));

  ipcMain.handle('settings:set', (_, { key, value }) => {
    store.set(key, value);
    const w = widget();
    if (key === 'alwaysOnTop' && w && !w.isDestroyed()) {
      w.setAlwaysOnTop(value, 'floating');
      w.webContents.send('alwaysOnTop:changed', value);
    }
    if (key === 'acrylic' && w && !w.isDestroyed()) {
      try {
        if (typeof w.setBackgroundMaterial === 'function') {
          w.setBackgroundMaterial(value ? 'acrylic' : 'none');
        }
      } catch (_) { /* ignore */ }
    }
  });

  ipcMain.handle('app:toggleAlwaysOnTop', () => {
    const next = !store.get('alwaysOnTop');
    store.set('alwaysOnTop', next);
    const w = widget();
    if (w && !w.isDestroyed()) {
      w.setAlwaysOnTop(next, 'floating');
      w.webContents.send('alwaysOnTop:changed', next);
    }
    return next;
  });

  ipcMain.handle('app:openSettings', () => { ctx.createSettingsWindow(); });
}

module.exports = { registerHandlers };
