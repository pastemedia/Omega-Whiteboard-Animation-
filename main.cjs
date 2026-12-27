const { app, BrowserWindow, ipcMain, dialog, session } = require("electron");
const { DatabaseSync } = require("node:sqlite"),
  fs = require("fs"),
  path = require("path"),
  { spawn } = require("child_process"),
  { once } = require("events");
if (app.isPackaged && process.argv.includes("--portable-profile")) {
  const userFolder = path.join(path.dirname(process.execPath), "InkTrailData");
  fs.mkdirSync(userFolder, { recursive: true });
  app.setPath("userData", userFolder);
  app.setPath("sessionData", userFolder);
}
const root = __dirname,
  home = app.getPath("userData"),
  prefs = path.join(home, "library.json"),
  projects = require("./projects.cjs")(home, root, atomic);
const safe = process.argv.includes("--safe-mode");
const offlineOnly =
  !process.argv.includes("--allow-updates") ||
  safe ||
  process.argv.includes("--offline") ||
  process.env.INKTRAIL_OFFLINE === "1";
if (offlineOnly) app.commandLine.appendSwitch("disable-background-networking");
if (safe) {
  app.commandLine.appendSwitch("use-gl", "angle");
  app.commandLine.appendSwitch("use-angle", "swiftshader");
  app.commandLine.appendSwitch("enable-unsafe-swiftshader");
}
function preferences() {
  if (safe || !fs.existsSync(prefs)) return {};
  try {
    return JSON.parse(fs.readFileSync(prefs, "utf8")) || {};
  } catch {
    fs.copyFileSync(prefs, prefs + ".damaged-" + Date.now());
    return {};
  }
}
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
const encoderCache = new Map();
async function encoder(gpu, width, height, kind = "h264") {
  if (gpu && Number.isInteger(width) && Number.isInteger(height)) {
    for (const codec of ["nvenc", "qsv", "amf"].map((k) => kind + "_" + k)) {
      if (typeof gpu === "string" && gpu !== "Auto" && gpu !== codec) continue;
      const cacheKey = kind + ":" + codec + ":" + width + "x" + height;
      if (encoderCache.has(cacheKey)) {
        const cached = encoderCache.get(cacheKey);
        if (cached) return cached;
        continue;
      }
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
        encoderCache.set(cacheKey, opts);
        return opts;
      } catch {
        encoderCache.set(cacheKey, null);
      }
    }
  }
  if (kind !== "h264") return null;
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
  fs.promises.readFile(path.join(root, "assets/english.tar.gz")),
);
handle("writeAsset", async (name, ext, bytes) => {
  if (
    ![
      "svg",
      "vtt",
      "srt",
      "zip",
      "wav",
      "json",
      "png",
      "pdf",
      "pptx",
      "html",
    ].includes(ext)
  )
    throw Error("Invalid format");
  let { filePath } = await dialog.showSaveDialog(win, {
    defaultPath: name.replace(/[^\p{L}\p{N} _-]/gu, "_") + "." + ext,
    filters: [{ name: ext.toUpperCase(), extensions: [ext] }],
  });
  if (filePath) atomic(filePath, bytes);
  return !!filePath;
});

const stmtCatalog = db.prepare(
  "select id,name,style,category from art order by rowid",
);
const stmtSearch = db.prepare("select id from art where art match ? order by rank");
const stmtArt = db.prepare("select svg from art where rowid=?");
const stmtCount = db.prepare("select count(*) as n from art");
handle("catalog", () => ({
  startup: !!launchFile,
  rows: stmtCatalog.all(),
  prefs: preferences(),
}));
handle("search", (q) => {
  let words = q.match(/[\p{L}\p{N}]+/gu)?.slice(0, 10);
  return words
    ? stmtSearch.all(words.map((w) => '"' + w + '"*').join(" ")).map((o) => o.id)
    : [];
});
const artRows = new Map(
  db
    .prepare("select rowid,id from art")
    .all()
    .map((r) => [r.id, r.rowid]),
);
handle("art", (ids) => ids.map((id) => stmtArt.get(artRows.get(id) ?? -1)?.svg));
let tmpSeq = 0;
function atomic(file, data) {
  const temp = file + "." + process.pid + "." + ++tmpSeq + ".tmp";
  try {
    fs.writeFileSync(temp, data);
    fs.renameSync(temp, file);
  } catch (err) {
    try {
      fs.rmSync(temp, { force: true });
    } catch {}
    throw err;
  }
}
handle("prefs", (p) => !safe && atomic(prefs, JSON.stringify(p)));
const filters = [{ name: "InkTrail project", extensions: ["inktrail"] }];
handle("save", async (data, name, thumbnail) => {
  const { filePath } = await dialog.showSaveDialog(win, {
    defaultPath: name.replace(/[^\p{L}\p{N} _-]/gu, "_") + ".inktrail",
    filters,
  });
  if (filePath) {
    if (fs.existsSync(filePath) && filePath.endsWith(".inktrail")) {
      const old = await fs.promises.readFile(filePath);
      if (old[0] === 80 && old[1] === 75)
        projects.snapshot(
          old,
          require("crypto")
            .createHash("sha256")
            .update(filePath)
            .digest("hex")
            .slice(0, 36),
          path.basename(filePath, ".inktrail") + " backup",
        );
    }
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
const suppliedProject = process.argv
  .find((a) => a.startsWith("--open-board="))
  ?.slice("--open-board=".length);
let launchFile =
  app.isPackaged && /^[a-z]:[\\/].+\.inktrail$/i.test(suppliedProject || "")
    ? suppliedProject
    : null;
handle("open", async (kind, id) => {
  if (kind === "startup") {
    const file = launchFile;
    launchFile = null;
    if (!file) return null;
    const stat = await fs.promises.stat(file);
    if (!stat.isFile() || stat.size > 1024 ** 3)
      throw Error("Choose a local project up to 1 GB");
    const data = await fs.promises.readFile(file);
    projects.remember(file);
    return data;
  }
  if (kind) return projects.read(kind, id);
  let r = await dialog.showOpenDialog(win, {
    filters: [
      { name: "InkTrail or Omega Motion", extensions: ["inktrail", "omotion"] },
    ],
  });
  if (!r.canceled) {
    const data = await fs.promises.readFile(r.filePaths[0]);
    projects.remember(r.filePaths[0]);
    return data;
  }
});
// One hidden renderer per export. Only the editor can start/control it.
// FFmpeg lifetime and final-file replacement stay in the existing encoder.
let background;
ipcMain.handle("renderBackground", (event, spec) => {
  if (event.sender !== win.webContents || !job || background)
    throw Error("No available export");
  const child = new BrowserWindow({
    show: false,
    skipTaskbar: true,
    webPreferences: {
      backgroundThrottling: false,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(root, "preload.cjs"),
      additionalArguments: ["--ink-render-child"],
    },
  });
  const wc = child.webContents;
  wc.setWindowOpenHandler(() => ({ action: "deny" }));
  wc.on("will-navigate", (e) => e.preventDefault());
  return new Promise((resolve, reject) => {
    const state = (background = {
      wc,
      paused: false,
      stop,
      ready: () => clearTimeout(startup),
    });
    const startup = setTimeout(
      () => stop("Background renderer did not start"),
      90000,
    );
    function stop(error) {
      if (background !== state) return;
      clearTimeout(startup);
      background = null;
      if (!child.isDestroyed()) child.destroy();
      if (error) reject(Error(error));
      else resolve(true);
    }
    wc.once("render-process-gone", (_, details) =>
      stop("Renderer stopped · " + details.reason),
    );
    child.once("closed", () => stop("Background window closed"));
    child
      .loadFile(path.join(root, "dist/index.html"), { hash: "render" })
      .then(() => {
        if (background !== state) return;
        wc.send("renderStart", spec);
        if (state.paused) wc.send("renderPause", true);
      })
      .catch((e) => stop(e.message));
  });
});
ipcMain.on("renderControl", (event, action) => {
  if (event.sender !== win.webContents || !background) return;
  if (action === "cancel") background.stop();
  else {
    background.paused = action === "pause";
    background.wc.send("renderPause", background.paused);
  }
});
ipcMain.on("renderReport", (event, progress, note) => {
  if (event.sender !== background?.wc) return;
  if (progress === "ready") background.ready();
  else if (progress === "done") background.stop();
  else if (progress === "failed")
    background.stop(note || "Frame rendering failed");
  else if (Number.isFinite(progress))
    win.webContents.send("renderProgress", progress, note);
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
let importing = false;
handle("modelPack", async () => {
  if (importing) throw Error("Import already running");
  const { filePaths } = await dialog.showOpenDialog(win, {
    title: "Choose extracted InkTrail Models folder",
    properties: ["openDirectory"],
  });
  if (!filePaths?.[0]) return "Cancelled";
  const dest = path.join(root, "ai", "weights"),
    manifest = require("./ai/models.json");
  if (fs.existsSync(dest))
    throw Error("Models already installed. Use full Setup to repair.");
  const stage = fs.mkdtempSync(path.join(root, "ai", ".pending-"));
  importing = true;
  try {
    for (const [model, entry] of Object.entries(manifest)) {
      for (const name of entry.files) {
        const file = path.join(stage, model, name);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        await fs.promises.copyFile(path.join(filePaths[0], model, name), file);
        const hash = require("node:crypto").createHash("sha256");
        for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
        if (hash.digest("hex") !== entry.hashes[name])
          throw Error("Invalid model file " + name);
      }
    }
    fs.renameSync(stage, dest);
    return "Offline models installed";
  } finally {
    importing = false;
    fs.rmSync(stage, { recursive: true, force: true });
  }
});
handle("diagnostics", () => {
  const fsInfo = fs.statfsSync(home);
  return [
    process.platform,
    process.arch,
    "Electron " + process.versions.electron,
    Math.round((fsInfo.bavail * fsInfo.bsize) / 1073741824) +
      " GB profile disk free",
    "Model index " +
      (fs.existsSync(path.join(root, "dist", "semantic.bin"))
        ? "available"
        : "missing"),

    Math.round(require("os").freemem() / 1048576) + " MB available",
    stmtCount.get().n + " illustrations",
    ...[
      "dist/fonts",
      "assets/english.tar.gz",
      "ai/weights",
      ...(process.platform === "win32"
        ? ["rhubarb/rhubarb.exe", "ffmpeg.exe"]
        : []),
    ].map(
      (file) =>
        file + (fs.existsSync(path.join(root, file)) ? " ✓" : " missing"),
    ),
  ].join(" · ");
});
handle("diagnose", async (w, h) => {
  const codecs = ["h264_nvenc", "h264_qsv", "h264_amf"];
  const results = await Promise.all(codecs.map((codec) => encoder(codec, w, h)));
  return codecs.filter((codec, i) => results[i]?.[1] === codec);
});
handle("fullscreen", () => win.setFullScreen(!win.isFullScreen()));
let screenWindow;
handle("monitor", async () => {
  if (screenWindow && !screenWindow.isDestroyed()) {
    screenWindow.focus();
    return;
  }
  const screen = require("electron").screen,
    here = screen.getDisplayMatching(win.getBounds());
  const other = screen.getAllDisplays().find((d) => d.id !== here.id);
  const monitor = new BrowserWindow({
    ...(other?.workArea || { width: 880, height: 540 }),
    backgroundColor: "#121419",
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });
  screenWindow = monitor;
  monitor.once("closed", () => {
    if (screenWindow === monitor) screenWindow = null;
  });
  monitor.setMenu(null);
  monitor.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  monitor.webContents.on("will-navigate", (e) => e.preventDefault());
  await monitor.loadFile(path.join(root, "dist/monitor.html"));
  if (other) monitor.setFullScreen(true);
});
handle("displays", () => {
  const screen = require("electron").screen,
    displays = screen.getAllDisplays(),
    active = screen.getDisplayMatching(win.getBounds());
  const next =
    displays[
      (displays.findIndex((d) => d.id === active.id) + 1) % displays.length
    ];
  if (displays.length > 1) {
    win.unmaximize();
    win.setBounds(next.workArea);
  }
  return displays.length;
});
handle(
  "begin",
  async (
    name,
    fps,
    wav,
    omega,
    batching,
    gpu,
    width,
    height,
    format = "MP4",
    offset = 0,
  ) => {
    if (
      !["MP4", "PNG", "WebM", "GIF", "HEVC", "AV1", "ProRes"].includes(
        format,
      ) ||
      !Number.isFinite(offset) ||
      offset < 0
    )
      throw Error("Invalid output settings");
    if (omega || batching) format = "MP4";
    const ext =
      { HEVC: "mp4", AV1: "mp4", ProRes: "mov" }[format] ||
      format.toLowerCase();
    const sequenceMode = format === "PNG";
    if (job || ![24, 30, 60].includes(fps))
      throw Error("Encoder busy or unsupported frame rate");
    if (batching && !batchFolder) throw Error("Choose a batch folder first");
    let { filePath } = sequenceMode
      ? await dialog.showSaveDialog(win, {
          title: "Choose a new folder name for PNG frames",
          defaultPath: "InkTrail frames",
        })
      : batching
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
              (omega ? ".omotion" : "." + ext),
            filters: omega
              ? [{ name: "Omega Motion", extensions: ["omotion"] }]
              : [{ name: format, extensions: [ext] }],
          });
    if (!filePath) return false;
    if (sequenceMode && fs.existsSync(filePath))
      throw Error("Choose a new folder name");
    const modern =
      gpu === "Auto" && ["HEVC", "AV1"].includes(format)
        ? await encoder(gpu, width, height, format.toLowerCase())
        : null;
    const opts = modern
      ? [...modern, "-movflags", "+faststart"]
      : format === "HEVC"
        ? [
            "-c:v",
            "libx265",
            "-preset",
            "fast",
            "-tag:v",
            "hvc1",
            "-crf",
            "23",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
          ]
        : format === "AV1"
          ? [
              "-c:v",
              "libaom-av1",
              "-cpu-used",
              "6",
              "-row-mt",
              "1",
              "-crf",
              "30",
              "-b:v",
              "0",
              "-pix_fmt",
              "yuv420p",
              "-movflags",
              "+faststart",
            ]
          : format === "ProRes"
            ? [
                "-c:v",
                "prores_ks",
                "-profile:v",
                "4",
                "-pix_fmt",
                "yuva444p10le",
              ]
            : sequenceMode
              ? ["-c:v", "png", "-pix_fmt", "rgba", "-start_number", "1"]
              : format === "GIF"
                ? ["-vf", "fps=15", "-loop", "0"]
                : format === "WebM"
                  ? [
                      "-c:v",
                      "libvpx-vp9",
                      "-pix_fmt",
                      "yuva420p",
                      "-auto-alt-ref",
                      "0",
                      "-b:v",
                      "0",
                      "-crf",
                      "28",
                      "-row-mt",
                      "1",
                    ]
                  : [
                      ...(await encoder(gpu, width, height)),
                      "-movflags",
                      "+faststart",
                    ];
    const hasAudio = !!(wav && !sequenceMode && format !== "GIF");
    const dir = fs.mkdtempSync(path.join(path.dirname(filePath), ".ink-")),
      out = path.join(dir, sequenceMode ? "frames" : "video." + ext),
      audio = path.join(dir, "track.wav");
    if (sequenceMode) fs.mkdirSync(out);
    if (hasAudio) await fs.promises.writeFile(audio, wav);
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
        ...(hasAudio
          ? [
              "-ss",
              String(offset),
              "-i",
              audio,
              "-c:a",
              format === "WebM" ? "libopus" : "aac",
              "-b:a",
              "192k",
              "-shortest",
            ]
          : []),
        ...opts,
        sequenceMode ? path.join(out, "frame-%06d.png") : out,
      ],
      { windowsHide: true },
    );
    const j = (job = { omega, proc, filePath, dir, out, err: "", closed: false });
    proc.stderr.on("data", (b) => (j.err = (j.err + b).slice(-2048)));
    proc.stdin.on("error", (e) => (j.err += e.message));
    proc.on("error", (e) => (j.err += e.message));
    j.exit = new Promise((resolve) =>
      proc.once("close", (code) => {
        j.closed = true;
        resolve(code);
      }),
    );
    return opts[1];
  },
);
handle("frame", async (data) => {
  const j = job;
  if (!j || j.err || j.closed || j.proc.stdin.destroyed)
    throw Error(j?.err || "Encoder closed");
  await new Promise((res, rej) => {
    const onClose = () => rej(Error(j.err || "Encoder closed"));
    j.proc.once("close", onClose);
    j.proc.stdin.write(data, (e) => {
      j.proc.removeListener("close", onClose);
      if (e) rej(e);
      else res(true);
    });
  });
});
handle("finish", async (cancel) => {
  let j = job;
  if (!j) return;
  try {
    if (cancel) {
      j.proc.stdin.destroy();
      j.proc.kill("SIGKILL");
    } else j.proc.stdin.end();
    const code = await j.exit;
    if (!cancel) {
      if (code !== 0) throw Error(j.err || "Encoding failed");
      if (j.omega) {
        const { zipSync, strToU8 } = require("fflate");
        let { project, media, board } = j.omega;
        const video = await fs.promises.readFile(j.out);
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
  // The editor, monitor and background export all share this session.
  if (offlineOnly) {
    session.defaultSession.webRequest.onBeforeRequest((request, respond) => {
      respond({ cancel: /^(https?|wss?|ftp):/i.test(request.url) });
    });
  }
  session.defaultSession.setPermissionRequestHandler((wc, p, cb, details) =>
    cb(
      win &&
        !win.isDestroyed() &&
        wc === win.webContents &&
        (p === "local-fonts" ||
          (p === "media" && !details.mediaTypes?.includes("video"))),
    ),
  );
  if (process.platform === "win32") app.setAppUserModelId("InkTrail.Studio");
  const updates = require("./updates.cjs").updater(home, (...args) =>
    require("electron").net.fetch(...args),
  );
  handle("about", () =>
    offlineOnly
      ? {
          ...updates.state,
          locked: true,
          automatic: false,
          message: "Updates disabled for this offline session.",
        }
      : updates.state,
  );
  handle("autoUpdates", (value) => !offlineOnly && updates.configure(value));
  handle("checkUpdates", () => {
    if (!offlineOnly) void updates.check();
  });
  handle("installUpdate", async () => {
    if (
      process.platform !== "win32" ||
      job ||
      tracing ||
      offlineOnly ||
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
        "Save your work first. Unsaved edits will be lost. This installer without a trusted publisher certificate installs for your Windows account, even if you are running a portable copy.",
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
    if (!offlineOnly && updates.state.automatic) void updates.check();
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
      backgroundThrottling: false,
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
    background?.stop();
    if (job) {
      let j = job;
      j.proc.stdin.destroy();
      j.proc.kill("SIGKILL");
      j.exit.then(() => clean(j));
    }
    app.quit();
  });
});
