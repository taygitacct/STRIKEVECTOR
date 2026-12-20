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
  openBongoPet: (opts) => ipcRenderer.invoke('bongo:open-pet', opts),
  closeBongoPet: () => ipcRenderer.invoke('bongo:close-pet'),
  restoreMainFromBongo: (target) =>
    ipcRenderer.invoke('bongo:restore-main', target === 'menu' ? 'menu' : Boolean(target)),
  showBongoContextMenu: (state) => ipcRenderer.invoke('bongo:show-context-menu', state),
  setBongoPetOpacity: (opacity) => ipcRenderer.invoke('bongo:set-opacity', opacity),
  setBongoPetAlwaysOnTop: (alwaysOnTop) => ipcRenderer.invoke('bongo:set-always-on-top', Boolean(alwaysOnTop)),
  setBongoPetClickThrough: (ignore) => ipcRenderer.invoke('bongo:set-ignore-mouse', Boolean(ignore)),
  setBongoPetScale: (scale) => ipcRenderer.invoke('bongo:resize-pet', scale),
  getBongoPetPosition: () => ipcRenderer.invoke('bongo:get-pet-pos'),
  setBongoPetPosition: (x, y) => ipcRenderer.invoke('bongo:move-pet-to', { x, y }),
  resetBongoPetPosition: () => ipcRenderer.invoke('bongo:reset-pet-pos'),
  onBongoOpenWardrobe: (listener) => {
    if (typeof listener !== 'function') return () => {};
    const handler = () => listener();
    ipcRenderer.on('bongo:open-wardrobe', handler);
    return () => {
      ipcRenderer.removeListener('bongo:open-wardrobe', handler);
    };
  },
  onBongoOpenMainMenu: (listener) => {
    if (typeof listener !== 'function') return () => {};
    const handler = () => listener();
    ipcRenderer.on('bongo:open-main-menu', handler);
    return () => {
      ipcRenderer.removeListener('bongo:open-main-menu', handler);
    };
  },
  onBongoGlobalInput: (listener) => {
    if (typeof listener !== 'function') return () => {};
    const handler = (_event, payload) => listener(payload);
    ipcRenderer.on('bongo:global-input', handler);
    return () => {
      ipcRenderer.removeListener('bongo:global-input', handler);
    };
  },
  onBongoSettingsUpdated: (listener) => {
    if (typeof listener !== 'function') return () => {};
    const handler = (_event, patch) => listener(patch);
    ipcRenderer.on('bongo:settings-updated', handler);
    return () => {
      ipcRenderer.removeListener('bongo:settings-updated', handler);
    };
  },
});
