const assert = require("node:assert/strict");
const code = require("esbuild").buildSync({
  entryPoints: ["fidelity.ts"],
  bundle: true,
  format: "cjs",
  write: false,
}).outputFiles[0].text;
const box = {};
new Function("module", code)(box);
const { integrated, mixGain } = box.exports;
const tone = Float32Array.from(
  { length: 44100 * 3 },
  (_, i) => 0.1 * Math.sin((i * 2 * Math.PI * 1000) / 44100),
);
const data = {
  length: tone.length,
  sampleRate: 44100,
  numberOfChannels: 2,
  getChannelData: () => tone,
};
assert.ok(Math.abs(integrated(data) + 20) < 0.1);
for (const target of [-14, -16, -23]) {
  const gain = mixGain(data, target);
  const out = tone.map((x) => x * gain);
  assert.ok(
    Math.abs(integrated({ ...data, getChannelData: () => out }) - target) <
      0.01,
  );
}
tone.fill(0);
assert.equal(mixGain(data, -16), 1);
tone[10] = 1;
assert.ok(mixGain(data, -14) <= 0.89);
const { Worker } = require("node:worker_threads");
const worker = new Worker(require.resolve("./trace-worker.cjs"));
let done = false;
worker.once("error", (err) => {
  console.error(err);
  process.exit(1);
});
worker.once("exit", (code) => {
  if (!done) {
    console.error("trace-worker exited unexpectedly", code);
    process.exit(1);
  }
});
worker.once("message", async (r) => {
  done = true;
  try {
    assert.ok(r.svg, r.error);
    assert.equal(r.svg.match(/<path /g).length, 1);
    console.log(
      "Integrated loudness, silence, peak guard and shadowed line scan passed",
    );
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  } finally {
    await worker.terminate();
  }
});
const rgba = Uint8Array.from({ length: 64 * 64 * 4 }, (_, i) =>
  Math.floor(i / 256) === 32 ? 12 : 130,
);
worker.postMessage({
  width: 64,
  height: 64,
  rgba,
  options: { centre: true, threshold: 165, adaptive: true, dust: 2, smooth: 1 },
});
