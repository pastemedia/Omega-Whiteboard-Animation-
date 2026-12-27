const { app, BrowserWindow, ipcMain, dialog, session } = require("electron");
const { DatabaseSync } = require("node:sqlite"),
  fs = require("fs"),
  path = require("path"),
  { spawn } = require("child_process"),
  { once } = require("events");
const root = __dirname,
  home = app.getPath("userData"),
  prefs = path.join(home, "library.json"),
  projects = require("./projects.cjs")(home, root, atomic);
const db = new DatabaseSync(path.join(root, "dist/library.db"), {
  readOnly: true,
});
const handle = (key, fn) => ipcMain.handle(key, (e, ...args) => fn(...args));
let win, job;
const { Worker } = require("node:worker_threads");
let tracing;
handle("trace", async (data) => {
  if (tracing) throw Error("Trace already running");
  const worker = (tracing = new Worker(path.join(root, "trace-worker.cjs")));
  try {
    return await new Promise((ok, fail) => {
      worker.once("message", (m) =>
        m.error ? fail(Error(m.error)) : ok(m.svg),
      );
      worker.once("error", fail);
      worker.once("exit", () => fail(Error("Trace cancelled")));
      worker.postMessage(data);
    });
  } finally {
    worker.terminate();
    tracing = null;
  }
});
const runFile = require("node:util").promisify(
  require("node:child_process").execFile,
);
let analyzing = false;
handle("lips", async (bytes) => {
  if (analyzing) throw Error("Already analyzing speech");
  const folder = fs.mkdtempSync(path.join(app.getPath("temp"), "ink-lips-"));
  analyzing = true;
  try {
    const exe =
      process.platform === "win32"
        ? path.join(root, "rhubarb", "rhubarb.exe")
        : path.join(root, "build/v4/Rhubarb-Lip-Sync-1.14.0-Linux/rhubarb");
    const audio = path.join(folder, "speech.wav");
    await fs.promises.writeFile(audio, bytes);
    // Some Windows environments discard the child's redirected stdout.
    const { stderr } = await runFile(
      exe,
      ["-r", "phonetic", "-f", "json", "-o", "mouth.json", "speech.wav"],
      {
        cwd: folder,
        windowsHide: true,
        timeout: 900000,
        maxBuffer: 32 * 1024 * 1024,
      },
    );
    const file = path.join(folder, "mouth.json");
    if (!fs.existsSync(file) || !fs.statSync(file).size)
      throw Error("No lip sync result. " + stderr.slice(-500));
    const { mouthCues } = JSON.parse(await fs.promises.readFile(file, "utf8"));
    if (!Array.isArray(mouthCues)) throw Error("Invalid speech cues");
    return mouthCues;
  } finally {
    analyzing = false;
    fs.rmSync(folder, { recursive: true, force: true });
  }
});
const ffmpeg =
  process.platform === "win32" ? path.join(root, "ffmpeg.exe") : "ffmpeg";
async function encoder(gpu, width, height) {
  if (gpu && Number.isInteger(width) && Number.isInteger(height)) {
    for (const codec of ["h264_nvenc", "h264_qsv", "h264_amf"]) {
      const opts = [
        "-c:v",
        codec,
        "-b:v",
        Math.max(4000, Math.round((width * height) / 140)) + "k",
        "-pix_fmt",
        "yuv420p",
      ];
      try {
        await runFile(
          ffmpeg,
          [
            "-loglevel",
            "error",
            "-f",
            "lavfi",
            "-i",
            "color=size=" + width + "x" + height,
            "-frames:v",
            "1",
            ...opts,
            "-f",
            "null",
            "-",
          ],
          { windowsHide: true, timeout: 7000 },
        );
        return opts;
      } catch {}
    }
  }
  return [
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "17",
    "-pix_fmt",
    "yuv420p",
  ];
}
handle("cancelTrace", () => tracing?.terminate());
handle("english", () =>
  fs.readFileSync(path.join(root, "assets/english.tar.gz")),
);
handle("writeAsset", async (name, ext, bytes) => {
  if (!["svg", "srt", "zip"].includes(ext)) throw Error("Invalid format");
  let { filePath } = await dialog.showSaveDialog(win, {
    defaultPath: name.replace(/[^\p{L}\p{N} _-]/gu, "_") + "." + ext,
    filters: [{ name: ext.toUpperCase(), extensions: [ext] }],
  });
  if (filePath) atomic(filePath, bytes);
  return !!filePath;
});

handle("catalog", () => ({
  rows: db
    .prepare("select id,name,style,category from art order by rowid")
    .all(),
  prefs: fs.existsSync(prefs) ? JSON.parse(fs.readFileSync(prefs, "utf8")) : {},
}));
handle("search", (q) => {
  let words = q.match(/[\p{L}\p{N}]+/gu)?.slice(0, 10);
  return words
    ? db
        .prepare("select id from art where art match ? order by rank")
        .all(words.map((w) => '"' + w + '"*').join(" "))
        .map((o) => o.id)
    : [];
});
const artRows = new Map(
  db
    .prepare("select rowid,id from art")
    .all()
    .map((r) => [r.id, r.rowid]),
);
handle("art", (ids) => {
  const read = db.prepare("select svg from art where rowid=?");
  return ids.map((id) => read.get(artRows.get(id) ?? -1)?.svg);
});
function atomic(file, data) {
  fs.writeFileSync(file + ".tmp", data);
  fs.renameSync(file + ".tmp", file);
}
handle("prefs", (p) => atomic(prefs, JSON.stringify(p)));
const filters = [{ name: "InkTrail project", extensions: ["inktrail"] }];
handle("save", async (data, name, thumbnail) => {
  const { filePath } = await dialog.showSaveDialog(win, {
    defaultPath: name.replace(/[^\p{L}\p{N} _-]/gu, "_") + ".inktrail",
    filters,
  });
  if (filePath) {
    atomic(filePath, data);
    projects.remember(filePath, thumbnail);
  }
  return !!filePath;
});
handle("projects", projects.list);
handle("snapshot", projects.snapshot);
handle("confirmChange", (name) =>
  dialog.showMessageBoxSync(win, {
    type: "question",
    buttons: ["Save", "Discard", "Cancel"],
    defaultId: 0,
    cancelId: 2,
    message: "Save changes to “" + name + "”?",
    detail:
      "Discard leaves your named file unchanged. A local recovery copy is kept.",
  }),
);
let checkClose = false;
handle("editorReady", () => {
  checkClose = true;
});
handle("closeEditor", () => {
  checkClose = false;
  win.close();
});
handle("open", async (kind, id) => {
  if (kind) return projects.read(kind, id);
  let r = await dialog.showOpenDialog(win, {
    filters: [
      { name: "InkTrail or Omega Motion", extensions: ["inktrail", "omotion"] },
    ],
  });
  if (!r.canceled) {
    const data = fs.readFileSync(r.filePaths[0]);
    projects.remember(r.filePaths[0]);
    return data;
  }
});
function clean(j) {
  if (j === job) job = null;
  fs.rmSync(j.dir, { recursive: true, force: true, maxRetries: 3 });
}
handle("offline", require("./offline.cjs"));
let batchFolder = "",
  sequence = 0;
handle("batch", async (start) => {
  if (!start) {
    batchFolder = "";
    return;
  }
  const { filePaths } = await dialog.showOpenDialog(win, {
    properties: ["openDirectory", "createDirectory"],
    title: "Choose a parent folder for batch videos",
  });
  if (!filePaths?.length) return false;
  batchFolder = fs.mkdtempSync(path.join(filePaths[0], "InkTrail-"));
  sequence = 0;
  return true;
});
handle("begin", async (name, fps, wav, omega, batching, gpu, width, height) => {
  if (job || ![24, 30, 60].includes(fps))
    throw Error("Encoder busy or unsupported frame rate");
  if (batching && !batchFolder) throw Error("Choose a batch folder first");
  let { filePath } = batching
    ? {
        filePath: path.join(
          batchFolder,
          String(++sequence).padStart(3, "0") +
            "-" +
            String(name)
              .replace(/[^\p{L}\p{N} _-]/gu, "_")
              .slice(0, 70) +
            ".mp4",
        ),
      }
    : await dialog.showSaveDialog(win, {
        defaultPath:
          name.replace(/[^\p{L}\p{N} _-]/gu, "_") +
          (omega ? ".omotion" : ".mp4"),
        filters: omega
          ? [{ name: "Omega Motion", extensions: ["omotion"] }]
          : [{ name: "MP4", extensions: ["mp4"] }],
      });
  if (!filePath) return false;
  const dir = fs.mkdtempSync(path.join(path.dirname(filePath), ".ink-")),
    out = path.join(dir, "video.mp4"),
    audio = path.join(dir, "track.wav");
  if (wav) fs.writeFileSync(audio, wav);
  const proc = spawn(
    ffmpeg,
    [
      "-loglevel",
      "error",
      "-f",
      "image2pipe",
      "-framerate",
      String(fps),
      "-vcodec",
      "png",
      "-i",
      "pipe:0",
      ...(wav ? ["-i", audio, "-c:a", "aac", "-b:a", "192k"] : []),
      ...(await encoder(gpu, width, height)),
      "-movflags",
      "+faststart",
      out,
    ],
    { windowsHide: true },
  );
  const j = (job = { omega, proc, filePath, dir, out, err: "" });
  proc.stderr.on("data", (b) => (j.err = (j.err + b).slice(-2048)));
  proc.stdin.on("error", (e) => (j.err += e.message));
  proc.on("error", (e) => (j.err += e.message));
  j.exit = new Promise((resolve) => proc.once("close", resolve));
  return true;
});
handle("frame", async (data) => {
  const j = job;
  if (!j || j.err || j.proc.stdin.destroyed)
    throw Error(j?.err || "Encoder closed");
  await new Promise((res, rej) =>
    j.proc.stdin.write(data, (e) => (e ? rej(e) : res(true))),
  );
});
handle("finish", async (cancel) => {
  let j = job;
  if (!j) return;
  try {
    if (cancel) j.proc.kill();
    else j.proc.stdin.end();
    const code = await j.exit;
    if (!cancel) {
      if (code !== 0) throw Error(j.err || "Encoding failed");
      if (j.omega) {
        const { zipSync, strToU8 } = require("fflate");
        let { project, media, board } = j.omega;
        const video = fs.readFileSync(j.out);
        if (
          video.length +
            board.length +
            Object.values(media).reduce((n, a) => n + a.length, 0) >
          1e9
        )
          throw Error("Omega project exceeds 1 GB");
        atomic(
          j.filePath,
          zipSync(
            {
              ...media,
              [project.assets[0]]: video,
              "edit.json": strToU8(JSON.stringify(project)),
              "board.json": board,
            },
            { level: 0 },
          ),
        );
      } else fs.renameSync(j.out, j.filePath);
    }
  } finally {
    clean(j);
  }
});
app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((wc, p, cb, details) =>
    cb(
      wc === win.webContents &&
        (p === "local-fonts" ||
          (p === "media" && !details.mediaTypes?.includes("video"))),
    ),
  );
  if (process.platform === "win32") app.setAppUserModelId("InkTrail.Studio");
  const updates = require("./updates.cjs").updater(home, (...args) =>
    require("electron").net.fetch(...args),
  );
  handle("about", () => updates.state);
  handle("autoUpdates", (value) => updates.configure(value));
  handle("checkUpdates", () => {
    void updates.check();
  });
  handle("installUpdate", async () => {
    if (
      process.platform !== "win32" ||
      job ||
      tracing ||
      !updates.state.ready ||
      updates.state.busy
    )
      return;
    const choice = dialog.showMessageBoxSync(win, {
      type: "question",
      buttons: ["Cancel", "Close and install"],
      cancelId: 0,
      defaultId: 0,
      message: "Close InkTrail and run Windows Setup?",
      detail:
        "Save your work first. Unsaved edits will be lost. This unsigned installer installs for your Windows account, even if you are running a portable copy.",
    });
    if (choice === 1)
      await updates.install(
        (file) =>
          new Promise((resolve, reject) => {
            const proc = spawn(file, [], { detached: true, stdio: "ignore" });
            proc.once("error", reject);
            proc.once("spawn", () => {
              proc.unref();
              resolve();
              checkClose = false;
              app.quit();
            });
          }),
      );
  });
  const automatic = () => {
    if (updates.state.automatic) void updates.check();
  };
  automatic();
  setInterval(automatic, 86400000).unref();
  win = new BrowserWindow({
    icon: path.join(root, "dist/mark.png"),
    width: 1520,
    height: 960,
    minWidth: 1060,
    minHeight: 720,
    backgroundColor: "#14161e",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(root, "preload.cjs"),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.on("close", (e) => {
    if (checkClose && !win.webContents.isCrashed()) {
      e.preventDefault();
      win.webContents.send("requestClose");
    }
  });
  win.setMenu(null);
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  win.loadFile(path.join(root, "dist/index.html"));
  win.on("closed", () => {
    if (job) {
      let j = job;
      j.proc.kill();
      j.exit.then(() => clean(j));
    }
    app.quit();
  });
});
