const { app, BrowserWindow, ipcMain, Menu, screen, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
}

const VALID_RESOLUTIONS = new Set(['desktop', '480p', '720p', '1080p', '1440p', '2560p']);

const RESOLUTION_DIMENSIONS = {
  '480p': { width: 854, height: 480 },
  '720p': { width: 1280, height: 720 },
  '1080p': { width: 1920, height: 1080 },
  '1440p': { width: 2560, height: 1440 },
  '2560p': { width: 4552, height: 2560 },
};

const DEFAULT_DISPLAY_SETTINGS = {
  resolution: 'desktop',
  borderless: true,
};

let mainWindow = null;
let currentFrameEnabled = false;
let lastWindowedResolution = '1080p';
let displaySettings = { ...DEFAULT_DISPLAY_SETTINGS };
let isRecreatingWindow = false;

function getSettingsFilePath() {
  return path.join(app.getPath('userData'), 'display-settings.json');
}

function sanitizeDisplaySettings(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_DISPLAY_SETTINGS };
  }
  const resolution =
    typeof raw.resolution === 'string' && VALID_RESOLUTIONS.has(raw.resolution)
      ? raw.resolution
      : DEFAULT_DISPLAY_SETTINGS.resolution;
  const borderless =
    typeof raw.borderless === 'boolean'
      ? raw.borderless
      : DEFAULT_DISPLAY_SETTINGS.borderless;
  return { resolution, borderless };
}

function loadDisplaySettings() {
  try {
    const filePath = getSettingsFilePath();
    if (!fs.existsSync(filePath)) {
      return { ...DEFAULT_DISPLAY_SETTINGS };
    }
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return sanitizeDisplaySettings(parsed);
  } catch {
    return { ...DEFAULT_DISPLAY_SETTINGS };
  }
}

function saveDisplaySettings(next) {
  try {
    const filePath = getSettingsFilePath();
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(next, null, 2), 'utf8');
  } catch {
    // Ignore read-only userData failures gracefully
  }
}

function getDesktopBounds() {
  const primary = screen.getPrimaryDisplay();
  return {
    x: primary.bounds.x,
    y: primary.bounds.y,
    width: primary.bounds.width,
    height: primary.bounds.height,
  };
}

function getFullStatePayload() {
  const bounds = getDesktopBounds();
  return {
    resolution: displaySettings.resolution,
    borderless: displaySettings.borderless,
    desktopWidth: bounds.width,
    desktopHeight: bounds.height,
  };
}

function resolveStartTarget() {
  const overrideUrl = process.env.STRIKEVECTOR_URL;
  if (overrideUrl && /^https?:\/\//i.test(overrideUrl)) {
    return { type: 'url', target: overrideUrl };
  }

  const packedHtml = path.join(__dirname, '..', 'dist-electron', 'index.html');
  if (fs.existsSync(packedHtml)) {
    return { type: 'file', target: packedHtml };
  }

  const standardDistHtml = path.join(__dirname, '..', 'dist', 'index.html');
  if (fs.existsSync(standardDistHtml)) {
    return { type: 'file', target: standardDistHtml };
  }

  return { type: 'url', target: 'http://localhost:3000' };
}

function pickDefaultWindowedResolution(bounds) {
  if (bounds.height >= 1600) return '1440p';
  if (bounds.height >= 1150) return '1080p';
  return '720p';
}

function applyGeometryToWindow(win, settings) {
  if (!win || win.isDestroyed()) return;
  const bounds = getDesktopBounds();

  if (settings.resolution === 'desktop') {
    win.setFullScreen(false);
    win.setBounds(bounds);
    if (settings.borderless) {
      win.setResizable(false);
    } else {
      win.setResizable(true);
      win.maximize();
    }
    return;
  }

  win.setFullScreen(false);
  win.setResizable(true);
  const preset = RESOLUTION_DIMENSIONS[settings.resolution] || RESOLUTION_DIMENSIONS['1080p'];
  win.setContentSize(preset.width, preset.height);
  win.center();
}

function notifyRendererSettingsChanged() {
  if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed()) {
    mainWindow.webContents.send('display:settings-changed', getFullStatePayload());
  }
}

function createMainWindow() {
  Menu.setApplicationMenu(null);

  const windowIconPath = path.join(__dirname, 'icon.png');
  const bounds = getDesktopBounds();
  const wantsFrame = !displaySettings.borderless;
  currentFrameEnabled = wantsFrame;

  const isDesktop = displaySettings.resolution === 'desktop';
  const preset = RESOLUTION_DIMENSIONS[displaySettings.resolution] || {
    width: bounds.width,
    height: bounds.height,
  };

  const win = new BrowserWindow({
    x: isDesktop ? bounds.x : undefined,
    y: isDesktop ? bounds.y : undefined,
    width: isDesktop ? bounds.width : preset.width,
    height: isDesktop ? bounds.height : preset.height,
    minWidth: 640,
    minHeight: 480,
    frame: wantsFrame,
    resizable: !(isDesktop && displaySettings.borderless),
    backgroundColor: '#07090f',
    title: 'STRIKEVECTOR — GPU Stick Fighter',
    autoHideMenuBar: true,
    show: false,
    ...(fs.existsSync(windowIconPath) ? { icon: windowIconPath } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow = win;

  win.once('ready-to-show', () => {
    if (!win.isDestroyed()) {
      applyGeometryToWindow(win, displaySettings);
      win.show();
      win.focus();
    }
  });

  // F11 or Alt+Enter toggles cleanly between Borderless Desktop Fullscreen and Windowed mode
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) {
      event.preventDefault();
      const b = getDesktopBounds();
      if (displaySettings.resolution === 'desktop' && displaySettings.borderless) {
        const nextRes = lastWindowedResolution || pickDefaultWindowedResolution(b);
        void applyDisplaySettings({ resolution: nextRes, borderless: false });
      } else {
        if (displaySettings.resolution !== 'desktop') {
          lastWindowedResolution = displaySettings.resolution;
        }
        void applyDisplaySettings({ resolution: 'desktop', borderless: true });
      }
    }
  });

  // Open external links safely in default browser instead of navigating Electron window away
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    const isFile = url.startsWith('file://');
    const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(url);
    if (!isFile && !isLocalhost) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) {
        void shell.openExternal(url);
      }
    }
  });

  const entry = resolveStartTarget();
  if (entry.type === 'file') {
    void win.loadFile(entry.target);
  } else {
    void win.loadURL(entry.target);
  }

  win.on('closed', () => {
    if (mainWindow === win) {
      mainWindow = null;
    }
  });
}

function applyDisplaySettings(rawNext) {
  const next = sanitizeDisplaySettings(rawNext);
  const frameChanged = currentFrameEnabled !== !next.borderless;

  if (next.resolution !== 'desktop') {
    lastWindowedResolution = next.resolution;
  }

  displaySettings = next;
  saveDisplaySettings(displaySettings);

  if (mainWindow && !mainWindow.isDestroyed()) {
    if (frameChanged) {
      isRecreatingWindow = true;
      const oldWin = mainWindow;
      createMainWindow();
      oldWin.destroy();
      isRecreatingWindow = false;
    } else {
      applyGeometryToWindow(mainWindow, displaySettings);
      notifyRendererSettingsChanged();
    }
  }

  return getFullStatePayload();
}

function registerIpcHandlers() {
  ipcMain.handle('display:get-settings', () => getFullStatePayload());
  ipcMain.handle('display:apply-settings', (_event, rawNext) => applyDisplaySettings(rawNext));
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  displaySettings = loadDisplaySettings();
  const bounds = getDesktopBounds();
  lastWindowedResolution =
    displaySettings.resolution !== 'desktop'
      ? displaySettings.resolution
      : pickDefaultWindowedResolution(bounds);

  registerIpcHandlers();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (isRecreatingWindow) return;
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
