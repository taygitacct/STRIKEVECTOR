const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('strikevectorDesktop', {
  isElectron: true,
  platform: process.platform,
  versions: {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
  },
  getDisplaySettings: () => ipcRenderer.invoke('display:get-settings'),
  applyDisplaySettings: (next) => ipcRenderer.invoke('display:apply-settings', next),
  onDisplaySettingsChanged: (listener) => {
    if (typeof listener !== 'function') return () => {};
    const handler = (_event, payload) => listener(payload);
    ipcRenderer.on('display:settings-changed', handler);
    return () => {
      ipcRenderer.removeListener('display:settings-changed', handler);
    };
  },
});
