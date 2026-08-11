const { app, BrowserWindow, screen } = require('electron');
const path = require('path');
const store = require('./store');
const { registerHandlers } = require('./ipc-handlers');
const { createTray } = require('./tray');

let widgetWin = null;
let settingsWin = null;
let positionSaveTimer = null;
let midnightTimer = null;

function checkMidnightReset() {
  const today = new Date().toISOString().slice(0, 10);
  if (store.get('lastResetDate') === today) return;

  const mode = store.get('carryOverMode');
  let tasks = store.get('tasks');

  if (mode === 'clear') {
    tasks = [];
  } else {
    // carry: keep only unfinished tasks (completed ones are cleared away)
    tasks = tasks.filter(t => !t.done);
  }

  store.set('tasks', tasks);
  store.set('lastResetDate', today);
  if (widgetWin && !widgetWin.isDestroyed()) {
    widgetWin.webContents.send('tasks:reset', tasks);
  }
}

function applyAcrylic(win) {
  if (!store.get('acrylic')) return;
  try {
    if (typeof win.setBackgroundMaterial === 'function') {
      win.setBackgroundMaterial('acrylic');
    }
  } catch (_) { /* unsupported OS build — ignore, rgba bg still applies */ }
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
    minHeight: 120,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    backgroundMaterial: store.get('acrylic') ? 'acrylic' : 'none',
    hasShadow: true,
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
  applyAcrylic(widgetWin);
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
  // Replay the entrance animation each time the widget is shown from the tray
  widgetWin.on('show', () => {
    if (widgetWin && !widgetWin.isDestroyed()) {
      widgetWin.webContents.send('widget:shown');
    }
  });
  widgetWin.on('close', (e) => { e.preventDefault(); widgetWin.hide(); });
  widgetWin.on('minimize', () => widgetWin.restore());
}

function createSettingsWindow() {
  if (settingsWin && !settingsWin.isDestroyed()) {
    settingsWin.focus();
    return settingsWin;
  }
  settingsWin = new BrowserWindow({
    width: 460,
    height: 600,
    frame: true,
    resizable: false,
    maximizable: false,
    skipTaskbar: false,
    title: 'Todo Widget — Settings',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/settings-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  settingsWin.loadFile(path.join(__dirname, '../renderer/settings/settings.html'));
  settingsWin.setMenuBarVisibility(false);
  settingsWin.once('ready-to-show', () => settingsWin.show());
  settingsWin.on('closed', () => { settingsWin = null; });
  return settingsWin;
}

// ── Single-instance lock ─────────────────────────────────────────────────
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
}

app.on('second-instance', () => {
  if (widgetWin && !widgetWin.isDestroyed()) {
    widgetWin.show();
    widgetWin.focus();
  }
});

function syncAutoLaunch() {
  if (!app.isPackaged) return;
  app.setLoginItemSettings({
    openAtLogin: store.get('openAtLogin'),
    args: ['--hidden'],
  });
}

app.whenReady().then(() => {
  if (!gotSingleInstanceLock) return;

  const startHidden = process.argv.includes('--hidden');

  checkMidnightReset();
  midnightTimer = setInterval(checkMidnightReset, 60_000);

  createWidgetWindow();
  if (startHidden) widgetWin.hide();

  registerHandlers({
    getWidgetWin: () => widgetWin,
    getSettingsWin: () => settingsWin,
    createSettingsWindow,
    applyAcrylicToAll: () => { applyAcrylic(widgetWin); },
  });
  createTray(widgetWin, store, app, createSettingsWindow);
  syncAutoLaunch();
});

app.on('window-all-closed', (e) => e.preventDefault());

module.exports = { getWidgetWin: () => widgetWin };
