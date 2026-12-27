const assert = require("node:assert/strict");
const { rig } = require("./sketchbook.cjs");
const build = require("esbuild").buildSync;
function bundle(source) {
  const code = build({
    stdin: { contents: source, resolveDir: process.cwd() },
    bundle: true,
    format: "cjs",
    write: false,
  }).outputFiles[0].text;
  const box = {};
  new Function("module", code)(box);
  return box.exports;
}
const { moves, shotPreset, voiceEdges, checkValue, mixGain } = bundle(
  'export * from "./pace";export * from "./fidelity"',
);
assert.equal(checkValue(new TextEncoder().encode("123456789")), "cbf43926");
const values = new Float32Array(1000);
const input = {
  sampleRate: 1000,
  length: 1000,
  numberOfChannels: 1,
  getChannelData: () => values,
};
const t = { trim: 0, start: 5, length: 1 };
assert.equal(voiceEdges(input, t), null);
values.fill(0.5, 200, 800);
const range = voiceEdges(input, t);
assert.deepEqual(range, { trim: 0.12, start: 5.12, length: 0.78 });
assert.ok(Math.abs(mixGain(input) * 0.5 - 10 ** (-18 / 20)) < 0.0001);
values[445] = 5;
assert.ok(mixGain(input) * 5 <= 0.89);
const cam = { x: 0, y: 1, zoom: 100, yaw: 0, pitch: 0, roll: 0 };
assert.equal(Object.keys(moves).length, 26);
for (const name in moves) {
  const keys = shotPreset(cam, name);
  assert.ok(
    keys.every((k) => k.f > 0 && Object.values(k.cam).every(Number.isFinite)),
  );
  assert.equal(keys.at(-1).f, 1);
}
const src = require("fs")
  .readFileSync("motion.ts", "utf8")
  .replace(
    'import { home, clamp } from "./engine";',
    "const home={},clamp=(n,a,b)=>Math.max(a,Math.min(n,b))",
  );
const { directorCamera, cameraAt } = bundle(src);
const board = {
  independentCamera: true,
  cameraCues: [
    { time: 0, cam },
    { time: 1, cam: { ...cam, x: 400 } },
    { time: 2, cam, cut: true },
  ],
};
assert.equal(directorCamera(board, 0.5).x, 200);
assert.equal(directorCamera(board, 1.9).x, 400);
assert.equal(directorCamera(board, 2).x, 0);
const items = Array.from({ length: 1200 }, (_, i) => ({
  cam: { ...cam, x: i },
  transition: 0,
  duration: 3,
  pause: 0,
  keys: [],
}));
for (let n = 0; n < 3600; n++)
  assert.equal(cameraAt(items, n).x, Math.floor(n / 3));
const costume = rig.character(
  {
    ...rig.profile(2),
    eyewear: "Square",
    uniform: "Clinic",
    gait: true,
    walkPhase: 0.32,
  },
  "Walking",
);
assert.ok(!/NaN|undefined/.test(costume));
console.log(
  "CRC32, audio headroom, silence, timed camera, one-hour schedule, camera presets and character checks passed",
);
