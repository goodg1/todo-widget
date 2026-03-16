const { ipcMain } = require('electron');
const store = require('./store');

function registerHandlers(widgetWin) {

  ipcMain.handle('tasks:get', () => store.get('tasks'));

  ipcMain.handle('tasks:update', (_, tasks) => {
    store.set('tasks', tasks);
  });

  ipcMain.handle('tasks:toggle', (_, { id }) => {
    const tasks = store.get('tasks');
    const idx = tasks.findIndex(t => t.id === id);
    if (idx === -1) return tasks;
    tasks[idx] = { ...tasks[idx], done: !tasks[idx].done };
    // Sink completed tasks to bottom, preserve relative order within each group
    const undone = tasks.filter(t => !t.done);
    const done   = tasks.filter(t =>  t.done);
    const sorted = [...undone, ...done];
    store.set('tasks', sorted);
    return sorted;
  });

  ipcMain.handle('settings:get', () => ({
    alwaysOnTop: store.get('alwaysOnTop'),
    openAtLogin: store.get('openAtLogin'),
  }));

  ipcMain.handle('settings:set', (_, { key, value }) => {
    store.set(key, value);
    if (key === 'alwaysOnTop' && widgetWin && !widgetWin.isDestroyed()) {
      widgetWin.setAlwaysOnTop(value, 'floating');
      widgetWin.webContents.send('alwaysOnTop:changed', value);
    }
  });

  ipcMain.handle('app:toggleAlwaysOnTop', () => {
    const next = !store.get('alwaysOnTop');
    store.set('alwaysOnTop', next);
    if (widgetWin && !widgetWin.isDestroyed()) {
      widgetWin.setAlwaysOnTop(next, 'floating');
      widgetWin.webContents.send('alwaysOnTop:changed', next);
    }
    return next;
  });
}

module.exports = { registerHandlers };
