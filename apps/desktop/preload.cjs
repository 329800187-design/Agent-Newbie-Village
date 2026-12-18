const { contextBridge, ipcRenderer } = require("electron");

const api = Object.freeze({
  app: Object.freeze({
    info: () => ipcRenderer.invoke("desktop:app-info"),
    quit: () => ipcRenderer.invoke("desktop:request-quit"),
    notify: payload => ipcRenderer.invoke("desktop:notify", payload),
  }),
  files: Object.freeze({
    chooseFile: options => ipcRenderer.invoke("desktop:choose-file", options),
    chooseDirectory: options => ipcRenderer.invoke("desktop:choose-directory", options),
    readSelectedFile: token => ipcRenderer.invoke("desktop:read-selected-file", { token }),
    saveText: payload => ipcRenderer.invoke("desktop:save-text", payload),
    openSelectedDirectory: token => ipcRenderer.invoke("desktop:open-selected-directory", { token }),
  }),
  backups: Object.freeze({
    writeLatest: content => ipcRenderer.invoke("desktop:write-latest-backup", { content }),
    list: () => ipcRenderer.invoke("desktop:list-backups"),
    openDirectory: () => ipcRenderer.invoke("desktop:open-backup-directory"),
  }),
  window: Object.freeze({
    bounds: () => ipcRenderer.invoke("desktop:window-bounds"),
    saveBounds: bounds => ipcRenderer.invoke("desktop:save-window-bounds", bounds),
  }),
  onMenuAction: callback => {
    if (typeof callback !== "function") return () => {};
    const listener = (_event, action) => callback(action);
    ipcRenderer.on("desktop:menu-action", listener);
    return () => ipcRenderer.removeListener("desktop:menu-action", listener);
  },
});

contextBridge.exposeInMainWorld("agentVillageDesktop", api);
