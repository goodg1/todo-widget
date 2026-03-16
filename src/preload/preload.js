const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  tasks: {
    get:    ()       => ipcRenderer.invoke('tasks:get'),
    update: (tasks)  => ipcRenderer.invoke('tasks:update', tasks),
    toggle: (id)     => ipcRenderer.invoke('tasks:toggle', { id }),
    onReset:(cb)     => ipcRenderer.on('tasks:reset', (_, tasks) => cb(tasks)),
  },
  settings: {
    get: ()      => ipcRenderer.invoke('settings:get'),
    set: (k, v)  => ipcRenderer.invoke('settings:set', { key: k, value: v }),
  },
  app: {
    toggleAlwaysOnTop:   ()   => ipcRenderer.invoke('app:toggleAlwaysOnTop'),
    onAlwaysOnTopChanged:(cb) => ipcRenderer.on('alwaysOnTop:changed', (_, v) => cb(v)),
  },
});
