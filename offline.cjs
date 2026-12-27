const path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os"),
  { fork, execFile } = require("node:child_process");
let active = false;
module.exports = async function offline(task, data, language) {
  if (active) throw Error("Wait for the current local task to finish");
  active = true;
  try {
    if (task === "voice" || task === "voices") {
      if (process.platform !== "win32")
        throw Error("Speech synthesis needs an installed Windows speech voice");
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ink-voice-")),
        out = path.join(dir, "voice.wav");
      try {
        await require("node:util").promisify(execFile)(
          path.join(
            process.env.SystemRoot,
            "System32",
            "WindowsPowerShell",
            "v1.0",
            "powershell.exe",
          ),
          [
            "-NoProfile",
            "-NonInteractive",
            "-Command",
            fs.readFileSync(path.join(__dirname, "ai", "speak.ps1"), "utf8"),
          ],
          {
            windowsHide: true,
            timeout: 120000,
            env: {
              ...process.env,
              INK_ENUM: task === "voices" ? "yes" : "no",
              INK_SPEAKER: String(language?.name || "").slice(0, 150),
              INK_RATE: String(
                Math.max(
                  -10,
                  Math.min(10, Math.round(Number(language?.rate) || 0)),
                ),
              ),
              INK_WAV: out,
              INK_TEXT: Buffer.from(String(data).slice(0, 4000)).toString(
                "base64",
              ),
            },
          },
        );
        if (task === "voices")
          return JSON.parse(
            fs.readFileSync(out, "utf8").replace(/^\uFEFF/, ""),
          );
        return fs.readFileSync(out);
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }
    if (
      !["semantic", "captions", "portrait", "writing", "script"].includes(task)
    )
      throw Error("Unsupported tool");
    if (!fs.existsSync(path.join(__dirname, "ai", "weights")))
      throw Error(
        "Import the extracted Models pack in Workspace or install full Setup.",
      );
    return await new Promise((resolve, reject) => {
      const child = fork(path.join(__dirname, "ai", "infer.cjs"), [], {
        execArgv: [],
        serialization: "advanced",
        env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
        windowsHide: true,
      });
      const timer = setTimeout(() => child.kill(), 900000);
      child.once("error", reject);
      child.once("exit", () => {
        clearTimeout(timer);
        reject(
          Error("Local model stopped. Check available memory and model files."),
        );
      });
      child.once("message", (m) =>
        m.error ? reject(Error(m.error)) : resolve(m.result),
      );
      child.send({ task, data, language });
    });
  } finally {
    active = false;
  }
};
