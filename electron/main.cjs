const {
  app,
  BrowserWindow,
  ClipboardItem,
  Menu,
  Tray,
  clipboard,
  dialog,
  ipcMain,
  nativeImage,
  screen,
  shell,
} = require("electron");
const fs = require("node:fs");
const path = require("path");
const { autoUpdater } = require("electron-updater");
const { DEFAULT_SETTINGS, readSettings, writeSettings } = require("./app-settings.cjs");

const isSmokeTest = process.env.IMAGE_COMPARE_SMOKE_TEST === "1";
const isE2ETest = process.env.IMAGE_COMPARE_E2E === "1";

if (isSmokeTest || isE2ETest || process.env.IMAGE_COMPARE_DISABLE_GPU === "1") {
  app.disableHardwareAcceleration();
}

let mainWindow = null;
let tray = null;
let isQuitting = false;
let settings = { ...DEFAULT_SETTINGS };
let updaterState = { status: "idle" };
let startupUpdateTimer = null;
let saveBoundsTimer = null;

function sendToWindows(channel, payload) {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      window.webContents.send(channel, payload);
    }
  }
}

function setUpdaterState(patch) {
  updaterState = { ...updaterState, ...patch };
  sendToWindows("updater:state", updaterState);
}

function configureUpdater() {
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on("checking-for-update", () => {
    setUpdaterState({ status: "checking" });
  });

  autoUpdater.on("update-available", (info) => {
    setUpdaterState({
      status: "available",
      version: info.version,
      message: undefined,
      percent: undefined,
    });
  });

  autoUpdater.on("update-not-available", () => {
    setUpdaterState({
      status: "not-available",
      version: app.getVersion(),
      message: undefined,
      percent: undefined,
    });
  });

  autoUpdater.on("download-progress", (progress) => {
    setUpdaterState({
      status: "downloading",
      percent: Math.round(progress.percent),
    });
  });

  autoUpdater.on("update-downloaded", (info) => {
    setUpdaterState({
      status: "downloaded",
      version: info.version,
      percent: 100,
    });
  });

  autoUpdater.on("error", (error) => {
    setUpdaterState({
      status: "error",
      message: error instanceof Error ? error.message : String(error),
    });
  });
}

async function checkForUpdates() {
  if (!app.isPackaged) {
    setUpdaterState({ status: "development", version: app.getVersion() });
    return updaterState;
  }

  if (updaterState.status === "checking" || updaterState.status === "downloading") {
    return updaterState;
  }

  setUpdaterState({
    status: "checking",
    message: undefined,
    percent: undefined,
  });

  try {
    await autoUpdater.checkForUpdates();
  } catch (error) {
    setUpdaterState({
      status: "error",
      message: error instanceof Error ? error.message : String(error),
    });
  }

  return updaterState;
}

async function downloadUpdate() {
  if (!app.isPackaged || updaterState.status !== "available") {
    return false;
  }

  try {
    await autoUpdater.downloadUpdate();
    return true;
  } catch (error) {
    setUpdaterState({
      status: "error",
      message: error instanceof Error ? error.message : String(error),
    });
    return false;
  }
}

function installUpdate() {
  if (!app.isPackaged || updaterState.status !== "downloaded") {
    return false;
  }

  isQuitting = true;
  autoUpdater.quitAndInstall(false, true);
  return true;
}

function applyLoginItemSettings() {
  if (!app.isPackaged) {
    return;
  }

  if (process.platform !== "win32" && process.platform !== "darwin") {
    return;
  }

  try {
    app.setLoginItemSettings({
      openAtLogin: settings.launchAtLogin,
      openAsHidden: settings.closeToTray,
    });
  } catch {
    // Login item settings are best-effort across platform policy changes.
  }
}

function applyZoom() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return;
  }

  mainWindow.webContents.setZoomFactor(settings.uiScale / 100);
}

function scheduleStartupUpdateCheck(delay = 6000) {
  if (startupUpdateTimer) {
    clearTimeout(startupUpdateTimer);
    startupUpdateTimer = null;
  }

  if (!settings.autoCheckUpdates || !app.isPackaged || isSmokeTest || isE2ETest) {
    return;
  }

  startupUpdateTimer = setTimeout(() => {
    startupUpdateTimer = null;
    void checkForUpdates();
  }, delay);
}

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow();
    return;
  }

  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }

  mainWindow.show();
  mainWindow.focus();
}

function buildTrayMenu() {
  return Menu.buildFromTemplate([
    {
      label: "显示主窗口",
      click: showMainWindow,
    },
    {
      label: "设置…",
      click: () => {
        showMainWindow();
        sendToWindows("app:open-settings", undefined);
      },
    },
    {
      label: "检查更新",
      click: () => {
        showMainWindow();
        sendToWindows("app:open-about", undefined);
        void checkForUpdates();
      },
    },
    { type: "separator" },
    {
      label: "退出",
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
}

function createTray() {
  if (tray) {
    return;
  }

  const icon = nativeImage.createFromPath(path.join(__dirname, "tray-icon.png"));
  tray = new Tray(icon);
  tray.setToolTip("图片对比工具");
  tray.setContextMenu(buildTrayMenu());
  tray.on("click", showMainWindow);
  tray.on("double-click", showMainWindow);
}

function syncTray() {
  if (settings.closeToTray) {
    createTray();
    return;
  }

  if (tray) {
    tray.destroy();
    tray = null;
  }
}

function configureApplicationMenu() {
  if (process.platform !== "darwin") {
    Menu.setApplicationMenu(null);
    return;
  }

  const template = [
    {
      label: app.name,
      submenu: [
        { role: "about" },
        { type: "separator" },
        { role: "services" },
        { type: "separator" },
        { role: "hide" },
        { role: "hideOthers" },
        { role: "unhide" },
        { type: "separator" },
        { role: "quit" },
      ],
    },
    {
      label: "Edit",
      submenu: [
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        { role: "delete" },
        { type: "separator" },
        { role: "selectAll" },
      ],
    },
    {
      label: "View",
      submenu: [{ role: "togglefullscreen" }],
    },
    {
      label: "Window",
      submenu: [
        { role: "minimize" },
        { role: "zoom" },
        { type: "separator" },
        { role: "front" },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function isLocalFilePath(value) {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 4096 &&
    path.isAbsolute(value)
  );
}

function registerIpc() {
  ipcMain.handle("settings:get", () => settings);

  ipcMain.handle("settings:set", (_event, patch) => {
    const previousAutoCheck = settings.autoCheckUpdates;
    settings = writeSettings(app, settings, patch);
    applyLoginItemSettings();
    syncTray();
    applyZoom();

    if (previousAutoCheck !== settings.autoCheckUpdates) {
      scheduleStartupUpdateCheck(500);
    }

    return settings;
  });

  ipcMain.handle("app:get-info", () => ({
    version: app.getVersion(),
    name: app.getName(),
    packaged: app.isPackaged,
    platform: process.platform,
  }));

  ipcMain.handle("app:open-external", async (_event, url) => {
    if (typeof url !== "string" || !url.startsWith("https://")) {
      return false;
    }

    await shell.openExternal(url);
    return true;
  });

  ipcMain.handle("files:open-path", async (_event, filePath) => {
    if (!isLocalFilePath(filePath)) {
      return false;
    }

    const error = await shell.openPath(filePath);
    return error === "";
  });

  ipcMain.handle("files:show-in-folder", (_event, filePath) => {
    if (!isLocalFilePath(filePath) || !fs.existsSync(filePath)) {
      return false;
    }

    shell.showItemInFolder(filePath);
    return true;
  });

  ipcMain.handle("files:copy-image", async (_event, filePath) => {
    if (!isLocalFilePath(filePath)) {
      return false;
    }

    const image = nativeImage.createFromPath(filePath);

    if (image.isEmpty()) {
      return false;
    }

    try {
      await clipboard.write([
        new ClipboardItem({
          "image/png": new Blob([image.toPNG()], { type: "image/png" }),
        }),
      ]);
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle("clipboard:write-text", async (_event, text) => {
    if (typeof text !== "string" || text.length === 0) {
      return false;
    }

    try {
      await clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle("clipboard:write-image", async (_event, data) => {
    if (
      !(data instanceof Uint8Array) ||
      data.byteLength === 0 ||
      data.byteLength > 40 * 1024 * 1024
    ) {
      return false;
    }

    const image = nativeImage.createFromBuffer(Buffer.from(data));

    if (image.isEmpty()) {
      return false;
    }

    try {
      await clipboard.write([
        new ClipboardItem({
          "image/png": new Blob([image.toPNG()], { type: "image/png" }),
        }),
      ]);
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle("export:choose-path", async (_event, payload) => {
    if (
      !payload ||
      typeof payload.defaultName !== "string" ||
      payload.defaultName.length === 0
    ) {
      return null;
    }

    const filters = Array.isArray(payload.filters)
      ? payload.filters
          .filter(
            (filter) =>
              filter &&
              typeof filter.name === "string" &&
              Array.isArray(filter.extensions),
          )
          .slice(0, 3)
      : [];
    const options = {
      title: "导出对比文件",
      defaultPath: path.join(
        app.getPath("pictures"),
        path.basename(payload.defaultName).slice(0, 160),
      ),
      filters,
    };
    const result = mainWindow
      ? await dialog.showSaveDialog(mainWindow, options)
      : await dialog.showSaveDialog(options);

    if (result.canceled || !result.filePath) {
      return null;
    }

    return result.filePath;
  });

  ipcMain.handle("export:write-file", async (_event, payload) => {
    if (!payload || !isLocalFilePath(payload.filePath)) {
      return null;
    }

    const data =
      payload.data instanceof Uint8Array
        ? payload.data
        : payload.data instanceof ArrayBuffer
          ? new Uint8Array(payload.data)
          : null;

    if (!data || data.byteLength === 0) {
      return null;
    }

    await fs.promises.writeFile(payload.filePath, Buffer.from(data));
    return payload.filePath;
  });

  ipcMain.handle("window:set-fullscreen", (_event, flag) => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      return false;
    }

    mainWindow.setFullScreen(Boolean(flag));
    return mainWindow.isFullScreen();
  });

  ipcMain.handle("updater:get-state", () => updaterState);
  ipcMain.handle("updater:check", () => checkForUpdates());
  ipcMain.handle("updater:download", () => downloadUpdate());
  ipcMain.handle("updater:install", () => installUpdate());
}

function getInitialWindowBounds() {
  const saved = settings.windowBounds;

  if (!saved) {
    return { width: 1440, height: 900 };
  }

  const { maximized: _maximized, ...savedBounds } = saved;

  if (!Number.isFinite(savedBounds.x) || !Number.isFinite(savedBounds.y)) {
    return { width: savedBounds.width, height: savedBounds.height };
  }

  if (!Number.isFinite(saved.x) || !Number.isFinite(saved.y)) {
    return { width: saved.width, height: saved.height };
  }

  const visible = screen.getAllDisplays().some(({ workArea }) => {
    const overlapX =
      Math.min(saved.x + saved.width, workArea.x + workArea.width) -
      Math.max(saved.x, workArea.x);
    const overlapY =
      Math.min(saved.y + saved.height, workArea.y + workArea.height) -
      Math.max(saved.y, workArea.y);

    return overlapX >= 80 && overlapY >= 80;
  });

  if (!visible) {
    return { width: saved.width, height: saved.height };
  }

  return saved;
}

function saveWindowBounds() {
  if (!mainWindow || mainWindow.isDestroyed() || isSmokeTest) {
    return;
  }

  const maximized = mainWindow.isMaximized();
  const bounds =
    maximized || mainWindow.isFullScreen()
      ? mainWindow.getNormalBounds()
      : mainWindow.getBounds();

  settings = writeSettings(app, settings, {
    windowBounds: { ...bounds, maximized },
  });
}

function scheduleSaveWindowBounds() {
  if (saveBoundsTimer) {
    clearTimeout(saveBoundsTimer);
  }

  saveBoundsTimer = setTimeout(() => {
    saveBoundsTimer = null;
    saveWindowBounds();
  }, 400);
}

function createWindow() {
  const initialBounds = getInitialWindowBounds();
  mainWindow = new BrowserWindow({
    ...initialBounds,
    minWidth: 1000,
    minHeight: 650,
    title: "图片管理与对比",
    ...(process.platform === "win32"
      ? { icon: path.join(__dirname, "../build/icon.ico") }
      : process.platform === "linux"
        ? { icon: path.join(__dirname, "../build/icon.png") }
        : {}),
    autoHideMenuBar: true,
    backgroundColor: "#0e0f11",
    show: !isSmokeTest,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      navigateOnDragDrop: false,
      webviewTag: false,
      devTools: !app.isPackaged && !isSmokeTest,
    },
  });

  mainWindow.on("close", (event) => {
    saveWindowBounds();

    if (!isQuitting && settings.closeToTray && !isSmokeTest && !isE2ETest && mainWindow) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on("resize", scheduleSaveWindowBounds);
  mainWindow.on("move", scheduleSaveWindowBounds);
  mainWindow.on("maximize", scheduleSaveWindowBounds);
  mainWindow.on("unmaximize", scheduleSaveWindowBounds);

  mainWindow.on("enter-full-screen", () => {
    mainWindow?.webContents.send("window:fullscreen-changed", true);
  });
  mainWindow.on("leave-full-screen", () => {
    mainWindow?.webContents.send("window:fullscreen-changed", false);
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));

  mainWindow.webContents.on("will-navigate", (event) => {
    event.preventDefault();
  });

  mainWindow.webContents.on("will-attach-webview", (event) => {
    event.preventDefault();
  });

  mainWindow.webContents.session.setPermissionCheckHandler(() => false);
  mainWindow.webContents.session.setPermissionRequestHandler(
    (_webContents, _permission, callback) => callback(false),
  );

  mainWindow.webContents.on("did-finish-load", () => {
    applyZoom();
    scheduleStartupUpdateCheck();
  });

  if (settings.windowBounds?.maximized) {
    mainWindow.maximize();
  }

  if (isSmokeTest) {
    mainWindow.webContents.once("did-finish-load", () => {
      console.log("IMAGE_COMPARE_ELECTRON_SMOKE_OK");
      app.quit();
    });

    mainWindow.webContents.once("did-fail-load", () => {
      app.exit(1);
    });
  }

  if (app.isPackaged || isSmokeTest || isE2ETest) {
    mainWindow.loadFile(path.join(__dirname, "../dist-renderer/index.html"));
  } else {
    mainWindow.loadURL("http://127.0.0.1:5173");
    mainWindow.webContents.openDevTools();
  }
}

async function startApplication() {
  settings = readSettings(app);
  registerIpc();
  configureApplicationMenu();
  configureUpdater();
  applyLoginItemSettings();
  createWindow();
  syncTray();
}

// Test harnesses may run while a real installed instance is open.
const hasSingleInstanceLock =
  isSmokeTest || isE2ETest ? true : app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", showMainWindow);

  app.on("before-quit", () => {
    saveWindowBounds();
    isQuitting = true;

    if (startupUpdateTimer) {
      clearTimeout(startupUpdateTimer);
      startupUpdateTimer = null;
    }

    if (saveBoundsTimer) {
      clearTimeout(saveBoundsTimer);
      saveBoundsTimer = null;
    }
  });

  app.whenReady().then(() => {
    void startApplication();

    app.on("activate", () => {
      if (isSmokeTest) {
        return;
      }

      showMainWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      app.quit();
    }
  });
}
