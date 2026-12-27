const { readFileSync } = require("node:fs");
const { unzipSync, strFromU8 } = require("fflate");
module.exports = function characters(add) {
  const files = unzipSync(
    readFileSync(__dirname + "/assets/character-pack.zip"),
  );
  const { items } = JSON.parse(strFromU8(files["manifest.json"]));
  for (const { id, title, category, description, path } of items) {
    if (!Object.hasOwn(files, path)) throw Error("Missing character asset: " + path);
    const svg = strFromU8(files[path]);
    add(
      "story-cast-" + String(id).padStart(3, "0"),
      title,
      "Story cast - " + category,
      "Colour",
      "story cast character people " + category + " " + description,
      svg,
    );
  }
};
