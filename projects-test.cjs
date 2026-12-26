const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict"),
  { randomUUID } = require("node:crypto");
const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "inktrail-"));
const init = () => require("./projects.cjs")(dir, __dirname, fs.writeFileSync);
try {
  const store = init();
  fs.writeFileSync(path.join(dir, "autosave.inktrail"), "old");
  for (let n = 0; n < 11; n++) {
    const id = randomUUID();
    for (let i = 0; i < 7; i++)
      store.snapshot(Buffer.from("board"), id, "Board " + n);
  }
  const copies = init().list().copies;
  assert.equal(copies.length, 51);
  assert.equal(copies[0].name, "Board 10");
  assert.equal(copies.filter((c) => c.name === "Board 10").length, 5);
  assert.equal(store.read("copy", "legacy").toString(), "old");
  assert.throws(() => store.read("copy", "../package.json"));
  for (const t of ["Big-Ideas", "Classroom", "Lift-off"])
    assert.ok(store.read("template", t).length);
  store.remember(path.resolve("Classroom.inktrail"));
  assert.equal(init().list().recent[0].name, "Classroom.inktrail");
  console.log(
    "Project retention, legacy recovery, templates and recents passed",
  );
} finally {
  fs.rmSync(dir, { recursive: true });
}
