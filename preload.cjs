const { contextBridge, ipcRenderer } = require("electron");
if (process.argv.includes("--ink-render-child")) {
  contextBridge.exposeInMainWorld("ink", {
    receive(fn) {
      ipcRenderer.once("renderStart", (_, spec) => fn(spec));
    },
    pause(fn) {
      ipcRenderer.on("renderPause", (_, flag) => fn(flag));
    },
    report(value, note) {
      ipcRenderer.send("renderReport", value, note);
    },
    frame(data) {
      return ipcRenderer.invoke("frame", data);
    },
  });
} else
  contextBridge.exposeInMainWorld("ink", {
    control(action) {
      ipcRenderer.send("renderControl", action);
    },
    onProgress(fn) {
      const cb = (_, progress, note) => fn(progress, note);
      ipcRenderer.on("renderProgress", cb);
      return () => ipcRenderer.removeListener("renderProgress", cb);
    },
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
        "renderBackground",
        "begin",
        "frame",
        "finish",
      ].map((k) => [k, (...args) => ipcRenderer.invoke(k, ...args)]),
    ),
  });
