const assert = require("node:assert/strict");
const { rig } = require("./sketchbook.cjs");
const js = require("esbuild").buildSync({
  entryPoints: ["pace.ts"],
  write: false,
  bundle: true,
  format: "cjs",
}).outputFiles[0].text;
const out = {};
new Function("module", js)(out);
const { shotLengths, handVisible, shotPreset } = out.exports;
const mixed = rig.blend(
  {
    poses: [
      { at: 0, bones: { Head: 20 } },
      { at: 1, bones: { Head: 60 } },
    ],
  },
  { poses: [{ at: 0.5, bones: { Head: 10 } }] },
);
assert.equal(mixed[1].bones.Head, 25);
const buf = new Float32Array(8000).fill(0.35);
buf.fill(0, 4300, 4700);
const shots = shotLengths(
  ["zero", "ones"],
  8,
  { start: 0, length: 8 },
  {
    sampleRate: 1000,
    length: 8000,
    numberOfChannels: 1,
    getChannelData: () => buf,
  },
);
assert.ok(shots[0] > 4.35 && shots[0] < 4.65);
assert.equal(shots[0] + shots[1], 8);
const lengths = shotLengths(["a", "a substantially longer shot", "short"], 15);
assert.ok(lengths[1] > lengths[2] && lengths[2] > lengths[0]);
const o = {
  penKeys: [
    { at: 0.2, show: false },
    { at: 0.8, show: true },
  ],
};
assert.deepEqual(
  [0, 0.2, 0.5, 0.8, 1].map((t) => handVisible(o, t)),
  [true, false, false, true, true],
);
assert.equal(
  shotPreset({ zoom: 100, x: 5, y: 10, yaw: 60 }, "Orbit")[0].cam.yaw,
  65,
);
console.log(
  "Gesture blend, audio pause, timing, pen and camera checks passed",
  shots,
);
