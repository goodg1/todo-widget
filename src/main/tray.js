const { Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

let tray = null;

function getTrayIcon() {
  const icoPath = path.join(__dirname, '../../build/icon.ico');
  if (fs.existsSync(icoPath)) return nativeImage.createFromPath(icoPath);
  return nativeImage.createFromDataURL(
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAABmJLR0QA/wD/AP+gvaeTAAAAAAAASUVORK5CYII='
  );
}

function buildMenu(widgetWin, store, appRef, createSettingsWindow) {
  return Menu.buildFromTemplate([
    {
      label: 'Show Widget',
      click: () => { if (widgetWin && !widgetWin.isDestroyed()) { widgetWin.show(); widgetWin.focus(); } },
    },
    {
      label: 'Hide Widget',
      click: () => { if (widgetWin && !widgetWin.isDestroyed()) widgetWin.hide(); },
    },
    { type: 'separator' },
    {
      label: 'Always on Top',
      type: 'checkbox',
      checked: store.get('alwaysOnTop'),
      click: (item) => {
        store.set('alwaysOnTop', item.checked);
        if (widgetWin && !widgetWin.isDestroyed()) {
          widgetWin.setAlwaysOnTop(true, item.checked ? 'floating' : 'normal');
          widgetWin.webContents.send('alwaysOnTop:changed', item.checked);
        }
        tray.setContextMenu(buildMenu(widgetWin, store, appRef, createSettingsWindow));
      },
    },
    {
      label: 'Start with Windows',
      type: 'checkbox',
      checked: store.get('openAtLogin'),
      click: (item) => {
        store.set('openAtLogin', item.checked);
        appRef.setLoginItemSettings({ openAtLogin: item.checked, args: ['--hidden'] });
        tray.setContextMenu(buildMenu(widgetWin, store, appRef, createSettingsWindow));
      },
    },
    { type: 'separator' },
    { label: 'Settings\u2026', click: () => createSettingsWindow && createSettingsWindow() },
    { type: 'separator' },
    { label: 'Quit', click: () => appRef.exit(0) },
  ]);
}

function createTray(widgetWin, store, appRef, createSettingsWindow) {
  tray = new Tray(getTrayIcon());
  tray.setToolTip('Todo Widget');
  tray.setContextMenu(buildMenu(widgetWin, store, appRef, createSettingsWindow));
  tray.on('double-click', () => {
    if (widgetWin && !widgetWin.isDestroyed()) {
      widgetWin.isVisible() ? widgetWin.focus() : widgetWin.show();
    }
  });
  return tray;
}

module.exports = { createTray };
