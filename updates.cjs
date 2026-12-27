const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const { pipeline } = require("node:stream/promises");
const pkg = require("./package.json");
const repo = "pastemedia/Omega-Whiteboard-Animation-";
function candidate(release, current = pkg.version) {
  if (release.draft || release.prerelease) return;
  const v = /^v(\d{1,6}\.\d{1,6}\.\d{1,6})$/.exec(release.tag_name)?.[1];
  if (!v) throw Error("Invalid release");
  const parts = current.split(".");
  const delta = v
    .split(".")
    .map((n, i) => Number(n) - Number(parts[i]))
    .find((n) => n !== 0);
  if (!delta || delta < 0) return;
  const name = "InkTrail-" + v + "-Setup-x64.exe";
  const url =
    "https://github.com/" + repo + "/releases/download/v" + v + "/" + name;
  const asset = Array.isArray(release?.assets)
    ? release.assets.find(
        (a) => a.name === name && a.browser_download_url === url,
      )
    : null;
  if (
    !/^sha256:[a-f0-9]{64}$/.test(asset?.digest) ||
    !Number.isSafeInteger(asset.size) ||
    asset.size <= 0 ||
    asset.size > 1024 ** 3
  )
    throw Error("Invalid installer metadata");
  return { name, url, size: asset.size, digest: asset.digest, version: v };
}
async function verify(file, target) {
  const hash = crypto.createHash("sha256");
  let bytes = 0;
  for await (const chunk of fs.createReadStream(file)) {
    bytes += chunk.length;
    hash.update(chunk);
  }
  if (bytes !== target.size || "sha256:" + hash.digest("hex") !== target.digest)
    throw Error("Installer verification failed");
}
function updater(home, get) {
  const folder = path.join(home, "updates"),
    settings = path.join(home, "updates.json");
  fs.mkdirSync(folder, { recursive: true });
  const state = {
    version: pkg.version,
    author: pkg.author,
    publisher: pkg.publisher,
    automatic: false,
    busy: false,
    ready: false,
    message: "No check yet.",
  };
  try {
    state.automatic = JSON.parse(fs.readFileSync(settings)).automatic === true;
  } catch {}
  let target, file;
  async function check() {
    if (state.busy || state.ready) return;
    state.busy = true;
    state.message = "Checking GitHub…";
    try {
      const res = await get(
        "https://api.github.com/repos/" + repo + "/releases/latest",
        { signal: AbortSignal.timeout(15000), cache: "no-store" },
      );
      if (!res.ok) {
        await res.body?.cancel?.().catch(() => {});
        throw Error();
      }
      if (res.url && new URL(res.url).protocol !== "https:") {
        await res.body?.cancel?.().catch(() => {});
        throw Error();
      }
      target = candidate(await res.json());
      if (!target) {
        state.message = "You have the latest version.";
        return;
      }
      file = path.join(folder, target.name);
      try {
        await verify(file, target);
      } catch {
        state.message = "Downloading " + target.version + "…";
        const download = await get(target.url, {
          signal: AbortSignal.timeout(900000),
        });
        if (!download.ok) {
          await download.body?.cancel?.().catch(() => {});
          throw Error();
        }
        if (download.url && new URL(download.url).protocol !== "https:") {
          await download.body?.cancel?.().catch(() => {});
          throw Error();
        }
        let received = 0;
        const temp = file + "." + crypto.randomUUID() + ".part";
        try {
          await pipeline(
            download.body,
            async function* (source) {
              for await (const chunk of source) {
                received += chunk.length;
                if (received > target.size) throw Error();
                state.message =
                  "Downloading " +
                  target.version +
                  " · " +
                  Math.floor((100 * received) / target.size) +
                  "%";
                yield chunk;
              }
            },
            fs.createWriteStream(temp, { flags: "wx" }),
          );
          await verify(temp, target);
          fs.renameSync(temp, file);
        } finally {
          fs.rmSync(temp, { force: true });
        }
      }
      state.ready = true;
      state.message =
        "Version " + target.version + " is ready. SHA-256 verified.";
    } catch {
      state.message =
        "Could not retrieve or verify the release. Check your connection and try again.";
    } finally {
      state.busy = false;
    }
  }
  return {
    state,
    check,
    configure(value) {
      const temp = settings + "." + process.pid + ".tmp";
      fs.writeFileSync(temp, JSON.stringify({ automatic: value === true }));
      fs.renameSync(temp, settings);
      state.automatic = value === true;
      if (state.automatic) void check();
    },
    async install(launch) {
      if (!state.ready || state.busy) return;
      state.busy = true;
      try {
        await verify(file, target);
        await launch(file);
      } catch {
        state.ready = false;
        state.message = "Installer unavailable or changed. Check again.";
      } finally {
        state.busy = false;
      }
    },
  };
}
module.exports = { updater, candidate, verify };
