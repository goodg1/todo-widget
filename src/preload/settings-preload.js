const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  skins: {
    getAll: ()   => ipcRenderer.invoke('skins:getAll'),
    apply:  (id) => ipcRenderer.invoke('skins:apply', { id }),
  },
  appearance: {
    get: ()  => ipcRenderer.invoke('appearance:get'),
    set: (a) => ipcRenderer.invoke('appearance:set', a),
  },
  settings: {
    get: ()     => ipcRenderer.invoke('settings:get'),
    set: (k, v) => ipcRenderer.invoke('settings:set', { key: k, value: v }),
  },
});
