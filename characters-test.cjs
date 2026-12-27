const assert = require("node:assert/strict");
const files = new Set(),
  artwork = new Set(),
  ids = new Set(),
  categories = {};
require("./characters.cjs")((id, name, category, style, tags, svg) => {
  assert.match(id, /^story-cast-\d{3}$/);
  assert.match(name, /^[\w ,.'()&-]+$/);
  assert.match(category, /^Story cast - (Poses|Actions|Emotions|Gestures)$/);
  assert.match(svg, /<svg [^>]*viewBox="0 0 400 500"/);
  assert.match(svg, /<path /);
  assert.doesNotMatch(
    svg,
    /<(?!\/?(?:svg|title|desc|g|circle|ellipse|rect|path)\b|\?xml )|\son\w+\s*=|href\s*=|url\s*\(/i,
  );
  files.add((category + "/" + name).toLowerCase());
  ids.add(id);
  artwork.add(svg);
  categories[category] = (categories[category] || 0) + 1;
});
for (const group of [files, artwork, ids]) assert.equal(group.size, 100);
assert.deepEqual(Object.values(categories), [25, 25, 25, 25]);
console.log("Story cast passed", categories);
const scenes = new Set();
require("./semiflat.cjs")((id, name, category, style, tags, svg) => {
  assert.match(id, /^semiflat-\d{3}$/);
  assert.equal(category, "Scenes");
  assert.match(svg, /viewBox="0 0 640 400"/);
  assert.doesNotMatch(
    svg,
    /<(?!\/?(?:svg|title|desc|g|circle|ellipse|rect|path|polygon|line)\b|\?xml )|\son\w+\s*=|href\s*=|url\s*\(|\bNaN\b|undefined/i,
  );
  assert.doesNotMatch(name, /[<>:"/\\|?*]/);
  scenes.add(name);
});
assert.equal(scenes.size, 100);
console.log("100 offline scenes passed");
