const assert = require("node:assert/strict"),
  fs = require("node:fs");
const code = require("esbuild").buildSync({
  stdin: {
    contents: 'export * from "./strokes";export * from "./timeline";',
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: "cjs",
  write: false,
}).outputFiles[0].text;
const box = {};
new Function("module", code)(box);
const { planStrokes, travelLength, timeline, linkedTrim } = box.exports;
const path = (a, b, fill = "none") => ({
  d: "M" + a + " 0H" + b,
  stroke: "black",
  width: 2,
  len: Math.abs(a - b),
  fill,
  opacity: 1,
  node: { getPointAtLength: (t) => ({ x: t ? b : a, y: 0 }) },
});
const ink = [
  path(0, 2),
  path(30, 40),
  path(12, 3),
  path(12, 3),
  path(15, 30, "red"),
  path(25, 30),
];
const plan = planStrokes(ink, true);
assert.equal(plan.length, 5);
assert.equal(plan[3], ink[4]);
assert.equal(plan[1].backwards, true);
assert.equal(planStrokes(ink).length, 6);
assert.ok(travelLength(plan) < travelLength(ink));
console.log("Pen travel", travelLength(ink), travelLength(plan));
const p = {
  fps: 30,
  name: "Field notes",
  items: [{ duration: 2 }, { duration: 1, at: 2 }],
  voice: { start: 3 },
  captions: [{ start: 2, end: 3, text: "Listen" }],
  markers: [{ at: 2 }],
  cameraCues: [{ time: 0 }, { time: 2 }],
};
const timing = [
  { start: 0, end: 2, lane: 0 },
  { start: 2, end: 3, lane: 1 },
];
const trim = linkedTrim(p, timing, 0, 1);
assert.equal(trim.voice.start, 2);
assert.equal(trim.markers[0].at, 1);
assert.equal(trim.captions[0].end, 2);
assert.equal(trim.items[1].at, 1);
assert.equal(trim.cameraCues[1].time, 1);
assert.throws(() =>
  linkedTrim({ ...p, cameraCues: [{ time: 1.5 }, { time: 2 }] }, timing, 0, 1),
);
assert.throws(() =>
  linkedTrim({ ...p, items: [p.items[0], { locked: true }] }, timing, 0, 1),
);
const shots = [
  { start: 0.25, end: 1, name: "One", file: "a.png", words: [] },
  { start: 1, end: 3, name: "Two", file: "b.png", words: [] },
];
const t = timeline(p, shots, 3, true);
assert.equal(t.tracks.children[1].children[0].OTIO_SCHEMA, "Gap.1");
assert.equal(
  t.tracks.children[1].children.reduce(
    (n, c) => n + c.source_range.duration.value,
    0,
  ),
  90,
);
assert.equal(
  t.tracks.children[1].children[2].metadata.InkTrail.captions[0],
  "Listen",
);
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(t));
console.log("Stroke planning, linked ripple and OTIO passed");
const fixed = { ...ink[1], fixed: true };
const bounded = planStrokes([ink[0], fixed, ink[2], ink[2]], true);
assert.equal(bounded[1], fixed);
assert.equal(bounded.length, 3);
assert.equal(
  box.exports.jumps(plan).reduce((n, j) => n + j.length, 0),
  travelLength(plan),
);
console.log("Protected strokes and travel overlay passed");
