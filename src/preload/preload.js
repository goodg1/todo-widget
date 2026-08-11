const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  tasks: {
    get:         ()        => ipcRenderer.invoke('tasks:get'),
    update:      (tasks)   => ipcRenderer.invoke('tasks:update', tasks),
    add:         (text)    => ipcRenderer.invoke('tasks:add', { text }),
    delete:      (id)      => ipcRenderer.invoke('tasks:delete', { id }),
    toggle:      (id)      => ipcRenderer.invoke('tasks:toggle', { id }),
    setPriority: (id, p)   => ipcRenderer.invoke('tasks:setPriority', { id, priority: p }),
    onReset:     (cb)      => ipcRenderer.on('tasks:reset', (_, tasks) => cb(tasks)),
  },
  appearance: {
    get:       ()   => ipcRenderer.invoke('appearance:get'),
    onChanged: (cb) => ipcRenderer.on('appearance:changed', (_, a) => cb(a)),
  },
  app: {
    openSettings:          ()  => ipcRenderer.invoke('app:openSettings'),
    onShown:              (cb) => ipcRenderer.on('widget:shown', () => cb()),
    onAlwaysOnTopChanged: (cb) => ipcRenderer.on('alwaysOnTop:changed', (_, v) => cb(v)),
  },
});
