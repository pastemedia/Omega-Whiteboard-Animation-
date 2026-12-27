const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("ink", {
  onClose(fn) {
    const cb = () => fn();
    ipcRenderer.on("requestClose", cb);
    return () => ipcRenderer.removeListener("requestClose", cb);
  },
  ...Object.fromEntries(
    [
      "about",
      "modelPack",
      "diagnostics",
      "diagnose",
      "fullscreen",
      "monitor",
      "displays",
      "batch",
      "offline",
      "projects",
      "snapshot",
      "confirmChange",
      "closeEditor",
      "editorReady",
      "autoUpdates",
      "checkUpdates",
      "installUpdate",
      "catalog",
      "trace",
      "lips",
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
});
