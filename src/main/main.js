const { app, BrowserWindow, screen } = require('electron');
const path = require('path');
const store = require('./store');
const { registerHandlers } = require('./ipc-handlers');
const { createTray } = require('./tray');

let widgetWin = null;
let positionSaveTimer = null;
let midnightTimer = null;

function checkMidnightReset() {
  const today = new Date().toISOString().slice(0, 10);
  if (store.get('lastResetDate') !== today) {
    const tasks = store.get('tasks').map(t => ({ ...t, done: false }));
    store.set('tasks', tasks);
    store.set('lastResetDate', today);
    if (widgetWin && !widgetWin.isDestroyed()) {
      widgetWin.webContents.send('tasks:reset', tasks);
    }
  }
}

function createWidgetWindow() {
  const saved = store.get('windowPosition');
  const savedSize = store.get('windowSize');
  const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize;
  const x = Math.min(Math.max(0, saved.x), sw - savedSize.width);
  const y = Math.min(Math.max(0, saved.y), sh - savedSize.height);

  widgetWin = new BrowserWindow({
    x,
    y,
    width: savedSize.width,
    height: savedSize.height,
    minWidth: 280,
    minHeight: 100,
    frame: false,
    transparent: true,
    hasShadow: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    resizable: true,
    maximizable: false,
    minimizable: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  widgetWin.loadFile(path.join(__dirname, '../renderer/widget/widget.html'));

  // Apply correct always-on-top level from stored preference
  widgetWin.setAlwaysOnTop(true, store.get('alwaysOnTop') ? 'floating' : 'normal');

  widgetWin.on('moved', () => {
    clearTimeout(positionSaveTimer);
    positionSaveTimer = setTimeout(() => {
      if (widgetWin && !widgetWin.isDestroyed()) {
        const [wx, wy] = widgetWin.getPosition();
        store.set('windowPosition', { x: wx, y: wy });
      }
    }, 300);
  });

  widgetWin.on('resize', () => {
    clearTimeout(positionSaveTimer);
    positionSaveTimer = setTimeout(() => {
      if (widgetWin && !widgetWin.isDestroyed()) {
        const [w, h] = widgetWin.getSize();
        store.set('windowSize', { width: w, height: h });
      }
    }, 300);
  });

  widgetWin.on('focus', () => widgetWin.setSkipTaskbar(true));
  // Hide instead of destroy when the close button is clicked
  widgetWin.on('close', (e) => { e.preventDefault(); widgetWin.hide(); });
  // Safety net: prevent OS-level minimization
  widgetWin.on('minimize', () => widgetWin.restore());
}

app.whenReady().then(() => {
  const startHidden = process.argv.includes('--hidden');

  // Run midnight check immediately, then every 60 seconds
  checkMidnightReset();
  midnightTimer = setInterval(checkMidnightReset, 60_000);

  createWidgetWindow();
  if (startHidden) widgetWin.hide();

  registerHandlers(widgetWin);
  createTray(widgetWin, store, app);
});

app.on('window-all-closed', (e) => e.preventDefault());
