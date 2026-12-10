const { contextBridge, ipcRenderer, webUtils } = require("electron");

function subscribe(channel, callback) {
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);

  return () => {
    ipcRenderer.removeListener(channel, listener);
  };
}

contextBridge.exposeInMainWorld("electronAPI", {
  platform: process.platform,
  app: {
    getInfo: () => ipcRenderer.invoke("app:get-info"),
    openExternal: (url) => ipcRenderer.invoke("app:open-external", url),
    onOpenSettings: (callback) => subscribe("app:open-settings", callback),
    onOpenAbout: (callback) => subscribe("app:open-about", callback),
  },
  settings: {
    get: () => ipcRenderer.invoke("settings:get"),
    set: (patch) => ipcRenderer.invoke("settings:set", patch),
  },
  updater: {
    getState: () => ipcRenderer.invoke("updater:get-state"),
    check: () => ipcRenderer.invoke("updater:check"),
    download: () => ipcRenderer.invoke("updater:download"),
    install: () => ipcRenderer.invoke("updater:install"),
    onState: (callback) => subscribe("updater:state", callback),
  },
  export: {
    saveFile: (payload) => ipcRenderer.invoke("export:save", payload),
  },
  files: {
    getPathForFile: (file) => {
      try {
        return webUtils.getPathForFile(file) || "";
      } catch {
        return "";
      }
    },
    openPath: (filePath) => ipcRenderer.invoke("files:open-path", filePath),
    showInFolder: (filePath) => ipcRenderer.invoke("files:show-in-folder", filePath),
    copyImage: (filePath) => ipcRenderer.invoke("files:copy-image", filePath),
  },
  clipboard: {
    writeText: (text) => ipcRenderer.invoke("clipboard:write-text", text),
    writeImage: (data) => ipcRenderer.invoke("clipboard:write-image", data),
  },
});
