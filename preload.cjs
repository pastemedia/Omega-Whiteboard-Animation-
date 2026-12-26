const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld(
  "ink",
  Object.fromEntries(
    [
      "about",
      "autoUpdates",
      "checkUpdates",
      "installUpdate",
      "catalog",
      "trace",
      "cancelTrace",
      "english",
      "writeAsset",
      "search",
      "art",
      "prefs",
      "save",
      "open",
      "begin",
      "frame",
      "finish",
    ].map((k) => [k, (...args) => ipcRenderer.invoke(k, ...args)]),
  ),
);
