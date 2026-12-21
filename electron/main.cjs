const { app, BrowserWindow, ipcMain, Menu, nativeImage, screen, shell, Tray } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.exit(0);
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
let bongoWindow = null;
let appTray = null;
let isQuitting = false;
let currentFrameEnabled = false;
let lastWindowedResolution = '1080p';
let displaySettings = { ...DEFAULT_DISPLAY_SETTINGS };
let isRecreatingWindow = false;
let lastBongoOpts = { opacity: 1, alwaysOnTop: true, scale: 1, posX: null, posY: null };
let globalInputProc = null;
let globalInputStdoutBuf = '';

function clampNumber(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function getBongoPetDimensions(scale) {
  const s = clampNumber(scale, 0.65, 1.6, 1);
  return {
    width: Math.round(272 * s),
    height: Math.round(244 * s),
  };
}

function getBongoDefaultPosition(width, height) {
  const area = screen.getPrimaryDisplay().workArea;
  return {
    x: Math.round(area.x + area.width - width - 24),
    y: Math.round(area.y + area.height - height - 10),
  };
}

function clampBongoPosition(x, y, width, height) {
  const displays = screen.getAllDisplays();
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const d of displays) {
    minX = Math.min(minX, d.workArea.x);
    minY = Math.min(minY, d.workArea.y);
    maxX = Math.max(maxX, d.workArea.x + d.workArea.width);
    maxY = Math.max(maxY, d.workArea.y + d.workArea.height);
  }
  if (!Number.isFinite(minX)) {
    return getBongoDefaultPosition(width, height);
  }
  return {
    x: Math.round(Math.max(minX - Math.round(width * 0.25), Math.min(maxX - Math.round(width * 0.75), x))),
    y: Math.round(Math.max(minY - Math.round(height * 0.2), Math.min(maxY - Math.round(height * 0.6), y))),
  };
}

function destroyTray() {
  if (appTray) {
    try {
      appTray.destroy();
    } catch {
      // Ignore already-destroyed tray
    }
    appTray = null;
  }
}

function teardownAppResources() {
  stopGlobalInputWatcher();
  if (bongoWindow) {
    const petWin = bongoWindow;
    bongoWindow = null;
    try {
      if (!petWin.isDestroyed()) {
        petWin.destroy();
      }
    } catch {
      // Ignore already-destroyed pet window
    }
  }
  destroyTray();
}

function forceShutdownApp() {
  if (isQuitting) {
    teardownAppResources();
    return;
  }
  isQuitting = true;
  teardownAppResources();
  app.quit();
  // Failsafe in case a stray GPU/child/renderer handle stalls Electron exit and keeps the single-instance lock
  const failsafeTimer = setTimeout(() => {
    app.exit(0);
  }, 1500);
  if (typeof failsafeTimer.unref === 'function') {
    failsafeTimer.unref();
  }
}

function ensureTray() {
  if (appTray) return appTray;
  const iconPath = path.join(__dirname, 'icon.png');
  const icon = fs.existsSync(iconPath)
    ? nativeImage.createFromPath(iconPath).resize({ width: 24, height: 24 })
    : nativeImage.createEmpty();
  appTray = new Tray(icon);
  appTray.setToolTip('STRIKEVECTOR — Bongo Boss Companion');
  appTray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: 'Back to Main Menu',
        click: () => restoreMainWindowFromBongo('menu'),
      },
      {
        label: 'Boss & Cosmetics Wardrobe',
        click: () => restoreMainWindowFromBongo(true),
      },
      {
        label: 'Show Bongo Boss Pet',
        click: () => openBongoPetWindow(lastBongoOpts),
      },
      { type: 'separator' },
      {
        label: 'Reset Pet Position',
        click: () => resetBongoPetPosition(),
      },
      {
        label: 'Hide Bongo Boss Pet',
        click: () => closeBongoPetWindow(),
      },
      { type: 'separator' },
      {
        label: 'Quit STRIKEVECTOR',
        click: () => forceShutdownApp(),
      },
    ]),
  );
  appTray.on('click', () => restoreMainWindowFromBongo('menu'));
  return appTray;
}

const WIN_GLOBAL_INPUT_PS = [
  'Add-Type -TypeDefinition @"',
  'using System;',
  'using System.Runtime.InteropServices;',
  'using System.Threading;',
  'public static class SvGlobalTap {',
  '  [DllImport("user32.dll")] public static extern short GetAsyncKeyState(int vKey);',
  '  public static void Run() {',
  '    bool[] prev = new bool[256];',
  '    int[] mouseVks = new int[] { 0x01, 0x02, 0x04 };',
  '    for (int i = 0; i < 256; i++) prev[i] = (GetAsyncKeyState(i) & 0x8000) != 0;',
  '    Console.Out.WriteLine("READY");',
  '    Console.Out.Flush();',
  '    while (true) {',
  '      for (int m = 0; m < mouseVks.Length; m++) {',
  '        int vk = mouseVks[m];',
  '        bool down = (GetAsyncKeyState(vk) & 0x8000) != 0;',
  '        if (down && !prev[vk]) { Console.Out.WriteLine("M"); Console.Out.Flush(); }',
  '        prev[vk] = down;',
  '      }',
  '      for (int vk = 0x08; vk <= 0xFE; vk++) {',
  '        if (vk >= 0xA0 && vk <= 0xA5) continue;',
  '        if (vk == 0xE5) continue;',
  '        bool down = (GetAsyncKeyState(vk) & 0x8000) != 0;',
  '        if (down && !prev[vk]) { Console.Out.WriteLine("K"); Console.Out.Flush(); }',
  '        prev[vk] = down;',
  '      }',
  '      Thread.Sleep(16);',
  '    }',
  '  }',
  '}',
  '"@',
  '[SvGlobalTap]::Run()',
].join('\n');

function isCursorInsideBongoWindow() {
  if (!bongoWindow || bongoWindow.isDestroyed()) return false;
  try {
    const pt = screen.getCursorScreenPoint();
    const b = bongoWindow.getBounds();
    return pt.x >= b.x && pt.x <= b.x + b.width && pt.y >= b.y && pt.y <= b.y + b.height;
  } catch {
    return false;
  }
}

function stopGlobalInputWatcher() {
  if (globalInputProc) {
    const proc = globalInputProc;
    globalInputProc = null;
    globalInputStdoutBuf = '';
    try {
      proc.stdout?.removeAllListeners();
      proc.stdout?.destroy();
    } catch {
      // Ignore pipe teardown errors
    }
    try {
      proc.kill();
    } catch {
      // Ignore already-exited helper
    }
    if (typeof proc.unref === 'function') {
      try {
        proc.unref();
      } catch {
        // Ignore
      }
    }
  }
}

function startGlobalInputWatcher() {
  if (process.platform !== 'win32') return;
  if (globalInputProc) return;
  if (!bongoWindow || bongoWindow.isDestroyed()) return;

  try {
    const proc = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-Command', WIN_GLOBAL_INPUT_PS],
      { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] },
    );
    globalInputProc = proc;
    globalInputStdoutBuf = '';

    proc.stdout.on('data', (chunk) => {
      if (!bongoWindow || bongoWindow.isDestroyed() || bongoWindow.webContents.isDestroyed()) {
        stopGlobalInputWatcher();
        return;
      }
      globalInputStdoutBuf += chunk.toString('utf8');
      let nlIdx = globalInputStdoutBuf.indexOf('\n');
      while (nlIdx !== -1) {
        const line = globalInputStdoutBuf.slice(0, nlIdx).trim();
        globalInputStdoutBuf = globalInputStdoutBuf.slice(nlIdx + 1);
        if (line === 'M') {
          if (!isCursorInsideBongoWindow()) {
            bongoWindow.webContents.send('bongo:global-input', { kind: 'mouse' });
          }
        } else if (line === 'K') {
          if (!bongoWindow.isFocused()) {
            bongoWindow.webContents.send('bongo:global-input', { kind: 'key' });
          }
        }
        nlIdx = globalInputStdoutBuf.indexOf('\n');
      }
    });

    proc.on('error', () => {
      if (globalInputProc === proc) {
        globalInputProc = null;
        globalInputStdoutBuf = '';
      }
    });

    proc.on('exit', () => {
      if (globalInputProc === proc) {
        globalInputProc = null;
        globalInputStdoutBuf = '';
      }
    });
  } catch {
    globalInputProc = null;
  }
}

function sendBongoSettingsPatch(patch) {
  if (bongoWindow && !bongoWindow.isDestroyed() && !bongoWindow.webContents.isDestroyed()) {
    bongoWindow.webContents.send('bongo:settings-updated', patch);
  }
}

function showBongoContextMenu(rawState) {
  if (!bongoWindow || bongoWindow.isDestroyed()) return false;
  const st = rawState && typeof rawState === 'object' ? rawState : {};
  const bossName = typeof st.bossName === 'string' && st.bossName ? st.bossName : 'Bongo Boss';
  const totalClicks = Number.isFinite(Number(st.totalClicks))
    ? Math.max(0, Math.floor(Number(st.totalClicks)))
    : 0;
  const muted = Boolean(st.muted);
  const showVocalizations = st.showVocalizations !== false;
  const alwaysOnTop =
    typeof st.alwaysOnTop === 'boolean' ? st.alwaysOnTop : lastBongoOpts.alwaysOnTop;
  const curScale = clampNumber(st.scale, 0.65, 1.6, lastBongoOpts.scale);

  const menu = Menu.buildFromTemplate([
    {
      label: `${bossName} (${totalClicks.toLocaleString()} clicks)`,
      enabled: false,
    },
    { type: 'separator' },
    {
      label: 'Back to Main Menu',
      click: () => restoreMainWindowFromBongo('menu'),
    },
    {
      label: 'Wardrobe & Bosses',
      click: () => restoreMainWindowFromBongo(true),
    },
    { type: 'separator' },
    {
      label: muted ? 'Unmute Clicks' : 'Mute Clicks',
      click: () => sendBongoSettingsPatch({ muted: !muted }),
    },
    {
      label: showVocalizations ? 'Hide Bubbles' : 'Show Bubbles',
      click: () => sendBongoSettingsPatch({ showVocalizations: !showVocalizations }),
    },
    {
      label: 'Always on Top',
      type: 'checkbox',
      checked: alwaysOnTop,
      click: (item) => {
        const next = Boolean(item.checked);
        lastBongoOpts.alwaysOnTop = next;
        if (bongoWindow && !bongoWindow.isDestroyed()) {
          bongoWindow.setAlwaysOnTop(next, 'screen-saver');
        }
        sendBongoSettingsPatch({ alwaysOnTop: next });
      },
    },
    {
      label: 'Size',
      submenu: [
        { label: 'Small (80%)', val: 0.8 },
        { label: 'Medium (100%)', val: 1.0 },
        { label: 'Large (130%)', val: 1.3 },
      ].map((sz) => ({
        label: sz.label,
        type: 'radio',
        checked: Math.abs(curScale - sz.val) < 0.08,
        click: () => {
          lastBongoOpts.scale = sz.val;
          if (bongoWindow && !bongoWindow.isDestroyed()) {
            const { width, height } = getBongoPetDimensions(sz.val);
            const [curX, curY] = bongoWindow.getPosition();
            const clamped = clampBongoPosition(curX, curY, width, height);
            bongoWindow.setBounds({ x: clamped.x, y: clamped.y, width, height });
            lastBongoOpts.posX = clamped.x;
            lastBongoOpts.posY = clamped.y;
          }
          sendBongoSettingsPatch({ scale: sz.val });
        },
      })),
    },
    { type: 'separator' },
    {
      label: 'Reset Position',
      click: () => {
        resetBongoPetPosition();
        sendBongoSettingsPatch({ posX: null, posY: null });
      },
    },
    {
      label: 'Hide Bongo Boss Pet',
      click: () => closeBongoPetWindow(),
    },
  ]);

  menu.popup({ window: bongoWindow });
  return true;
}

function closeBongoPetWindow() {
  stopGlobalInputWatcher();
  if (bongoWindow && !bongoWindow.isDestroyed()) {
    bongoWindow.close();
  }
  bongoWindow = null;
  return true;
}

function resetBongoPetPosition() {
  if (!bongoWindow || bongoWindow.isDestroyed()) return false;
  const { width, height } = getBongoPetDimensions(lastBongoOpts.scale);
  const pos = getBongoDefaultPosition(width, height);
  lastBongoOpts.posX = pos.x;
  lastBongoOpts.posY = pos.y;
  bongoWindow.setPosition(pos.x, pos.y);
  return true;
}

function restoreMainWindowFromBongo(target = false) {
  closeBongoPetWindow();
  if (!mainWindow || mainWindow.isDestroyed()) {
    createMainWindow();
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
    if (!mainWindow.webContents.isDestroyed()) {
      if (target === 'menu') {
        mainWindow.webContents.send('bongo:open-main-menu');
      } else if (target === true) {
        mainWindow.webContents.send('bongo:open-wardrobe');
      }
    }
  }
  return true;
}

function openBongoPetWindow(rawOpts) {
  const opts = rawOpts && typeof rawOpts === 'object' ? rawOpts : {};
  lastBongoOpts = {
    opacity: clampNumber(opts.opacity, 0.3, 1, lastBongoOpts.opacity),
    alwaysOnTop:
      typeof opts.alwaysOnTop === 'boolean' ? opts.alwaysOnTop : lastBongoOpts.alwaysOnTop,
    scale: clampNumber(opts.scale, 0.65, 1.6, lastBongoOpts.scale),
    posX: typeof opts.posX === 'number' && Number.isFinite(opts.posX) ? opts.posX : lastBongoOpts.posX,
    posY: typeof opts.posY === 'number' && Number.isFinite(opts.posY) ? opts.posY : lastBongoOpts.posY,
  };

  ensureTray();

  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.hide();
  }

  const { width, height } = getBongoPetDimensions(lastBongoOpts.scale);
  const rawPos =
    lastBongoOpts.posX !== null && lastBongoOpts.posY !== null
      ? { x: lastBongoOpts.posX, y: lastBongoOpts.posY }
      : getBongoDefaultPosition(width, height);
  const pos = clampBongoPosition(rawPos.x, rawPos.y, width, height);

  if (bongoWindow && !bongoWindow.isDestroyed()) {
    bongoWindow.setSize(width, height);
    bongoWindow.setPosition(pos.x, pos.y);
    bongoWindow.setOpacity(lastBongoOpts.opacity);
    bongoWindow.setAlwaysOnTop(lastBongoOpts.alwaysOnTop, 'screen-saver');
    bongoWindow.show();
    bongoWindow.focus();
    startGlobalInputWatcher();
    return true;
  }

  const windowIconPath = path.join(__dirname, 'icon.png');

  const petWin = new BrowserWindow({
    x: pos.x,
    y: pos.y,
    width,
    height,
    transparent: true,
    frame: false,
    alwaysOnTop: lastBongoOpts.alwaysOnTop,
    skipTaskbar: true,
    hasShadow: false,
    resizable: false,
    backgroundColor: '#00000000',
    title: 'STRIKEVECTOR — Bongo Boss',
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

  bongoWindow = petWin;
  petWin.setOpacity(lastBongoOpts.opacity);
  petWin.setAlwaysOnTop(lastBongoOpts.alwaysOnTop, 'screen-saver');

  petWin.once('ready-to-show', () => {
    if (!petWin.isDestroyed()) {
      petWin.show();
      petWin.focus();
      startGlobalInputWatcher();
    }
  });

  petWin.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  petWin.webContents.on('will-navigate', (event, url) => {
    const isFile = url.startsWith('file://');
    const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(url);
    if (!isFile && !isLocalhost) {
      event.preventDefault();
    }
  });

  const entry = resolveStartTarget();
  if (entry.type === 'file') {
    void petWin.loadFile(entry.target, { query: { bongoPet: '1' } });
  } else {
    const parsed = new URL(entry.target);
    parsed.searchParams.set('bongoPet', '1');
    void petWin.loadURL(parsed.toString());
  }

  petWin.on('closed', () => {
    if (bongoWindow === petWin) {
      stopGlobalInputWatcher();
      bongoWindow = null;
    }
  });

  return true;
}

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
    if (!isRecreatingWindow && !isQuitting) {
      forceShutdownApp();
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

  ipcMain.handle('bongo:open-pet', (_event, opts) => openBongoPetWindow(opts));
  ipcMain.handle('bongo:close-pet', () => closeBongoPetWindow());
  ipcMain.handle('bongo:restore-main', (_event, target) =>
    restoreMainWindowFromBongo(target === 'menu' ? 'menu' : Boolean(target)),
  );
  ipcMain.handle('bongo:show-context-menu', (_event, state) => showBongoContextMenu(state));
  ipcMain.handle('bongo:set-opacity', (_event, rawOpacity) => {
    const next = clampNumber(rawOpacity, 0.3, 1, lastBongoOpts.opacity);
    lastBongoOpts.opacity = next;
    if (bongoWindow && !bongoWindow.isDestroyed()) {
      bongoWindow.setOpacity(next);
    }
    return true;
  });
  ipcMain.handle('bongo:set-always-on-top', (_event, rawTop) => {
    const next = Boolean(rawTop);
    lastBongoOpts.alwaysOnTop = next;
    if (bongoWindow && !bongoWindow.isDestroyed()) {
      bongoWindow.setAlwaysOnTop(next, 'screen-saver');
    }
    return true;
  });
  ipcMain.handle('bongo:set-ignore-mouse', (_event, rawIgnore) => {
    if (bongoWindow && !bongoWindow.isDestroyed()) {
      bongoWindow.setIgnoreMouseEvents(Boolean(rawIgnore), { forward: true });
    }
    return true;
  });
  ipcMain.handle('bongo:resize-pet', (_event, rawScale) => {
    const nextScale = clampNumber(rawScale, 0.65, 1.6, lastBongoOpts.scale);
    lastBongoOpts.scale = nextScale;
    if (bongoWindow && !bongoWindow.isDestroyed()) {
      const { width, height } = getBongoPetDimensions(nextScale);
      const [curX, curY] = bongoWindow.getPosition();
      const clamped = clampBongoPosition(curX, curY, width, height);
      bongoWindow.setBounds({ x: clamped.x, y: clamped.y, width, height });
      lastBongoOpts.posX = clamped.x;
      lastBongoOpts.posY = clamped.y;
    }
    return true;
  });
  ipcMain.handle('bongo:get-pet-pos', () => {
    if (bongoWindow && !bongoWindow.isDestroyed()) {
      const [x, y] = bongoWindow.getPosition();
      return { x, y };
    }
    return null;
  });
  ipcMain.handle('bongo:move-pet-to', (_event, rawPos) => {
    if (!bongoWindow || bongoWindow.isDestroyed() || !rawPos || typeof rawPos !== 'object') {
      return false;
    }
    const x = Number(rawPos.x);
    const y = Number(rawPos.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const { width, height } = getBongoPetDimensions(lastBongoOpts.scale);
    const clamped = clampBongoPosition(x, y, width, height);
    bongoWindow.setPosition(clamped.x, clamped.y);
    lastBongoOpts.posX = clamped.x;
    lastBongoOpts.posY = clamped.y;
    return true;
  });
  ipcMain.handle('bongo:reset-pet-pos', () => resetBongoPetPosition());
}

if (gotSingleInstanceLock) {
  app.on('second-instance', () => {
    if (isQuitting) return;
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
      return;
    }
    if (bongoWindow && !bongoWindow.isDestroyed() && bongoWindow.isVisible()) {
      restoreMainWindowFromBongo('menu');
      return;
    }
    createMainWindow();
  });

  app.on('before-quit', () => {
    isQuitting = true;
    teardownAppResources();
  });

  app.on('will-quit', () => {
    teardownAppResources();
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
    if (appTray && !isQuitting && mainWindow && !mainWindow.isDestroyed()) return;
    if (process.platform !== 'darwin') {
      forceShutdownApp();
    }
  });
}
