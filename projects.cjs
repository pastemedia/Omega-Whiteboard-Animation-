const fs = require("node:fs"),
  path = require("node:path");
const { randomUUID } = require("node:crypto");
module.exports = function projects(home, root, atomic) {
  const folder = path.join(home, "recovery"),
    recent = path.join(home, "recent.json"),
    legacy = path.join(home, "autosave.inktrail");
  fs.mkdirSync(folder, { recursive: true });
  let files = [];
  try {
    files = JSON.parse(fs.readFileSync(recent))
      .filter((f) => typeof f === "string" && /\.(inktrail|omotion)$/i.test(f))
      .slice(0, 8);
  } catch {}
  const thumbs = path.join(home, "previews.json");
  let covers = {};
  try {
    const parsed = JSON.parse(fs.readFileSync(thumbs, "utf8"));
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
      covers = parsed;
  } catch {}
  function remember(file, thumbnail) {
    if (!/\.(inktrail|omotion)$/i.test(file)) return;
    files = [file, ...files.filter((f) => f !== file)].slice(0, 8);
    try {
      atomic(recent, JSON.stringify(files));
      if (
        thumbnail?.startsWith("data:image/jpeg;base64,") &&
        thumbnail.length < 400000
      )
        covers[file] = thumbnail;
      covers = Object.fromEntries(files.map((f) => [f, covers[f]]));
      atomic(thumbs, JSON.stringify(covers));
    } catch (err) {
      console.warn("Cannot update recent projects", err.message);
    }
  }
  function versions() {
    return fs
      .readdirSync(folder)
      .filter((f) =>
        /^\d{13}-[a-f0-9-]{36}-[a-f0-9-]{36}-.*\.inktrail$/i.test(f),
      )
      .sort()
      .reverse()
      .map((id) => ({
        id,
        time: Number(id.slice(0, 13)),
        board: id.slice(14, 50),
        name: id.slice(88, -9),
      }));
  }
  let lastTime = versions()[0]?.time || 0;
  function snapshot(data, key, name) {
    if (!/^[a-f0-9-]{36}$/.test(key)) throw Error("Invalid session");
    const label =
      String(name)
        .replace(/[^\p{L}\p{N} _-]/gu, "")
        .trim()
        .slice(0, 42) || "Untitled";
    lastTime = Math.max(Date.now(), lastTime + 1);
    atomic(
      path.join(
        folder,
        [lastTime, key, randomUUID(), label].join("-") + ".inktrail",
      ),
      data,
    );
    const seen = new Map(),
      rank = new Map();
    for (const item of versions()) {
      if (!rank.has(item.board)) rank.set(item.board, rank.size);
      const count = (seen.get(item.board) || 0) + 1;
      seen.set(item.board, count);
      if (count > 5 || rank.get(item.board) >= 10)
        fs.rmSync(path.join(folder, item.id), { force: true });
    }
  }
  function list() {
    const copies = versions();
    if (fs.existsSync(legacy))
      copies.push({
        id: "legacy",
        name: "InkTrail 2.1 autosave",
        time: fs.statSync(legacy).mtimeMs,
      });
    return {
      copies,
      recent: files.map((file) => ({
        file,
        name: path.basename(file),
        thumbnail: covers[file],
      })),
    };
  }
  function read(kind, id) {
    let file;
    if (kind === "recent" && files.includes(id)) file = id;
    if (kind === "copy" && list().copies.some((c) => c.id === id))
      file = id === "legacy" ? legacy : path.join(folder, id);
    if (
      kind === "template" &&
      ["Big-Ideas", "Lift-off", "Classroom"].includes(id)
    )
      file = path.join(root, id + ".inktrail");
    if (!file || !fs.existsSync(file))
      throw Error(
        "Project unavailable. Use Open project to locate a moved file.",
      );
    const data = fs.readFileSync(file);
    if (kind === "recent") remember(file);
    return data;
  }
  return { remember, snapshot, list, read };
};
