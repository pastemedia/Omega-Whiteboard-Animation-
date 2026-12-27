const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const esbuild = require("esbuild");

if (typeof Uint8Array.prototype.toHex !== "function") {
  Uint8Array.prototype.toHex = function toHex() {
    return Buffer.from(this.buffer, this.byteOffset, this.byteLength).toString(
      "hex",
    );
  };
}

function loadTs(entry, mocks = {}) {
  const code = esbuild.buildSync({
    entryPoints: [entry],
    bundle: true,
    format: "cjs",
    platform: "node",
    loader: { ".svg": "text" },
    write: false,
  }).outputFiles[0].text;
  const mod = { exports: {} };
  const fakeWindow = mocks.window || {
    ink: {},
    dispatchEvent() {},
    addEventListener() {},
    removeEventListener() {},
  };
  const fn = new Function(
    "module",
    "exports",
    "require",
    "window",
    "document",
    "navigator",
    "indexedDB",
    "IDBKeyRange",
    "performance",
    "requestAnimationFrame",
    "cancelAnimationFrame",
    "BroadcastChannel",
    "AudioContext",
    "Image",
    "DOMParser",
    code,
  );
  fn(
    mod,
    mod.exports,
    require,
    fakeWindow,
    mocks.document || {},
    mocks.navigator || {},
    mocks.indexedDB,
    mocks.IDBKeyRange,
    mocks.performance || globalThis.performance,
    mocks.requestAnimationFrame || (() => 0),
    mocks.cancelAnimationFrame || (() => {}),
    mocks.BroadcastChannel || class { close() {} },
    mocks.AudioContext || class {},
    mocks.Image || class {},
    mocks.DOMParser ||
      class {
        parseFromString() {
          return {
            querySelectorAll: () => [],
            querySelector: () => null,
            documentElement: { getAttribute: () => "" },
          };
        }
      },
  );
  return mod.exports;
}

function makeFakeIndexedDB() {
  const stores = new Map([
    ["jobs", new Map()],
    ["frames", new Map()],
  ]);
  let nextId = 1;
  const keyStr = (k) => JSON.stringify(k);
  const inRange = (k, range) => {
    if (!range) return true;
    const [a0, a1] = k;
    const [l0, l1] = range.lower;
    const [u0, u1] = range.upper;
    if (a0 < l0 || a0 > u0) return false;
    if (a0 === l0 && a1 < l1) return false;
    if (a0 === u0 && a1 > u1) return false;
    return true;
  };
  const makeRequest = (exec) => {
    const req = { result: undefined, error: null, onsuccess: null, onerror: null };
    queueMicrotask(() => {
      try {
        req.result = exec();
        req.onsuccess?.();
      } catch (err) {
        req.error = err;
        req.onerror?.();
      }
    });
    return req;
  };
  const makeStore = (name, tx) => {
    const map = stores.get(name);
    const finish = (fn) => {
      const req = makeRequest(fn);
      tx._pending.push(
        new Promise((res, rej) => {
          const origOk = req.onsuccess;
          const origErr = req.onerror;
          req.onsuccess = () => {
            origOk?.();
            res();
          };
          req.onerror = () => {
            origErr?.();
            rej(req.error);
          };
        }),
      );
      return req;
    };
    return {
      getAll: () => finish(() => [...map.values()]),
      get: (k) => finish(() => map.get(keyStr(k))),
      add: (val) =>
        finish(() => {
          const id = nextId++;
          const rec = { ...val, id };
          map.set(keyStr(id), rec);
          return id;
        }),
      put: (val, k) =>
        finish(() => {
          const key = k !== undefined ? k : val.id;
          map.set(keyStr(key), val);
          return key;
        }),
      delete: (k) =>
        finish(() => {
          if (k && k.__bound) {
            for (const raw of [...map.keys()]) {
              if (inRange(JSON.parse(raw), k)) map.delete(raw);
            }
          } else {
            map.delete(keyStr(k));
          }
        }),
      count: (range) =>
        finish(() => {
          let n = 0;
          for (const raw of map.keys()) {
            if (inRange(JSON.parse(raw), range)) n++;
          }
          return n;
        }),
    };
  };
  const db = {
    objectStoreNames: { contains: (n) => stores.has(n) },
    createObjectStore: (n) => stores.set(n, new Map()),
    transaction: () => {
      const tx = {
        _pending: [],
        oncomplete: null,
        onerror: null,
        onabort: null,
        error: null,
        objectStore: (n) => makeStore(n, tx),
      };
      queueMicrotask(() => {
        Promise.all(tx._pending).then(
          () => tx.oncomplete?.(),
          (err) => {
            tx.error = err;
            tx.onerror?.();
          },
        );
      });
      return tx;
    },
  };
  const indexedDB = {
    open: () => {
      const r = { result: db, onupgradeneeded: null, onsuccess: null, onerror: null, onblocked: null };
      queueMicrotask(() => {
        r.onupgradeneeded?.();
        r.onsuccess?.();
      });
      return r;
    },
  };
  const IDBKeyRange = {
    bound: (lower, upper) => ({ __bound: true, lower, upper }),
  };
  return { indexedDB, IDBKeyRange, stores };
}

function refSoften(input, maxDb) {
  const rate = input.sampleRate,
    len = input.length,
    r = Math.max(1, Math.round(rate / 18000)),
    win = 2 * r + 1;
  const chans = Array.from({ length: input.numberOfChannels }, (_, i) =>
    input.getChannelData(i),
  );
  const out = chans.map(() => new Float32Array(len));
  const attack = 1 - Math.exp(-1 / (0.002 * rate)),
    release = 1 - Math.exp(-1 / (0.065 * rate));
  const amount = Math.min(12, Math.max(0, maxDb));
  const last = len - 1;
  let high = 0,
    low = 0;
  for (let i = 0; i < len; i++) {
    let peak = 0,
      base = 0;
    const bands = [];
    for (let k = 0; k < chans.length; k++) {
      const a = chans[k];
      let s = 0;
      for (let j = i - r; j <= i + r; j++)
        s += a[j < 0 ? 0 : j > last ? last : j];
      const mean = s / win;
      const band = a[i] - mean;
      bands.push(band);
      peak = Math.max(peak, Math.abs(band));
      base = Math.max(base, Math.abs(mean));
    }
    high += (peak - high) * (peak > high ? attack : release);
    low += (base - low) * (base > low ? attack : release);
    const activity = Math.min(
      1,
      Math.max(0, (high - 0.008 - 0.35 * low) / (0.045 + 0.25 * low)),
    );
    const reduction = activity > 0 ? 1 - Math.pow(10, (-amount * activity) / 20) : 0;
    for (let k = 0; k < chans.length; k++)
      out[k][i] = chans[k][i] - bands[k] * reduction;
  }
  return out;
}

async function main() {
  // 1. deess.ts sliding-window parity across multiple 4096-sample boundaries
  {
    const { soften } = loadTs("deess.ts");
    const len = 10000;
    const rate = 44100;
    const makeSignal = (phase) =>
      Float32Array.from({ length: len }, (_, i) => {
        if (i < 1500) return 0; // silence segment
        const low = 0.25 * Math.sin((2 * Math.PI * 220 * i) / rate + phase);
        const burst =
          i >= 3800 && i < 8600
            ? 0.45 * Math.sin((2 * Math.PI * 9500 * i) / rate + phase)
            : 0;
        return low + burst;
      });
    const inCh = [makeSignal(0), makeSignal(0.35)];
    const outCh = [new Float32Array(len), new Float32Array(len)];
    const input = { sampleRate: rate, length: len, numberOfChannels: 2, getChannelData: (k) => inCh[k] };
    const output = { sampleRate: rate, length: len, numberOfChannels: 2, getChannelData: (k) => outCh[k] };
    soften(input, output, 9);
    const ref = refSoften(input, 9);
    let maxDiff = 0;
    let inBurstEnergy = 0;
    let outBurstEnergy = 0;
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < len; i++) {
        maxDiff = Math.max(maxDiff, Math.abs(outCh[k][i] - ref[k][i]));
        if (i < 1500) assert.equal(outCh[k][i], 0, "Silence must remain exact 0");
        if (i >= 4200 && i < 8400) {
          inBurstEnergy += inCh[k][i] * inCh[k][i];
          outBurstEnergy += outCh[k][i] * outCh[k][i];
        }
      }
    }
    assert.ok(maxDiff < 1e-6, "deess sliding-window parity drift: " + maxDiff);
    assert.ok(outBurstEnergy < inBurstEnergy * 0.75, "deess must attenuate high-frequency bursts");
  }

  // 2. checkpoints.ts roundtrip, tamper rejection, diskHeadroom & jobBudget
  {
    const fake1 = makeFakeIndexedDB();
    const { checkpoints } = loadTs("checkpoints.ts", {
      indexedDB: fake1.indexedDB,
      IDBKeyRange: fake1.IDBKeyRange,
      navigator: {
        storage: {
          estimate: async () => ({ quota: 300 * 1024 * 1024, usage: 44 * 1024 * 1024 - 500 }),
        },
      },
    });
    // diskHeadroom = 300MB - (44MB - 500) - 256MB = 500 bytes
    const cp = await checkpoints(7, 10);
    const frameA = new Uint8Array(200).fill(42);
    const frameB = new Uint8Array(200).fill(99);
    const frameC = new Uint8Array(200).fill(7);
    assert.equal(await cp.write(0, frameA), true);
    const readA = await cp.read(0);
    assert.deepEqual(readA, frameA);
    // Tamper stored blob bytes to verify SHA-256 rejection
    const stored = fake1.stores.get("frames").get(JSON.stringify([7, 0]));
    stored.blob = new Blob([new Uint8Array(200).fill(123)]);
    assert.equal(await cp.read(0), null, "Tampered frame must fail hash check");
    // Next write fits within 500-byte diskHeadroom; third must be rejected
    assert.equal(await cp.write(1, frameB), true);
    assert.equal(await cp.write(2, frameC), false, "diskHeadroom must stop writes before exhausting quota");

    // Now test jobBudget cap when diskHeadroom is huge
    const fake2 = makeFakeIndexedDB();
    const { checkpoints: checkpoints2 } = loadTs("checkpoints.ts", {
      indexedDB: fake2.indexedDB,
      IDBKeyRange: fake2.IDBKeyRange,
      navigator: {
        storage: {
          estimate: async () => ({ quota: 10 * 1024 * 1024 * 1024, usage: 0 }),
        },
      },
    });
    const cp2 = await checkpoints2(9, 1); // 1 MB job budget
    assert.equal(await cp2.write(0, new Uint8Array(600 * 1024).fill(1)), true);
    assert.equal(await cp2.write(1, new Uint8Array(600 * 1024).fill(2)), false, "jobBudget must cap writes");
  }

  // 3. interchange.ts aspect ratio guard & corrupt ZIP rejection
  {
    const { omegaPack, presentationText } = loadTs("interchange.ts");
    await assert.rejects(
      () => omegaPack({ name: "Bad", width: 1000, height: 700, items: [] }, 2, () => false),
      /aspect ratio/i,
    );
    await assert.rejects(
      () =>
        presentationText({
          name: "broken.pptx",
          size: 8,
          arrayBuffer: async () => new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]).buffer,
        }),
    );
  }

  // 4. projects.cjs corrupt metadata resilience, 5-copy cap & invalid UUID rejection
  {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "inktrail-proj-test-"));
    try {
      fs.writeFileSync(path.join(tmp, "previews.json"), "{corrupt json");
      fs.writeFileSync(path.join(tmp, "recent.json"), "not-an-array");
      const atomic = (file, data) => fs.writeFileSync(file, data);
      const makeProjects = require("./projects.cjs");
      const store = makeProjects(tmp, tmp, atomic);
      assert.deepEqual(store.list().recent, []);
      assert.throws(() => store.snapshot(Buffer.from("x"), "not-a-uuid", "Bad"), /Invalid session/);
      const session = randomUUID();
      for (let i = 0; i < 7; i++) {
        store.snapshot(Buffer.from("board-" + i), session, "Board " + i);
      }
      assert.equal(
        store.list().copies.filter((c) => c.board === session).length,
        5,
        "Recovery copies must cap at 5 per session",
      );
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }

  // 5. gap-review.tsx pure helpers
  {
    const { samePage, cutIndex, holdThenCut } = loadTs("gap-review.tsx");
    const blank = new Uint8ClampedArray(256 * 256 * 4).fill(255);
    const drawn = blank.slice();
    for (let i = 0; i < 400; i++) drawn[i * 4] = 0;
    assert.equal(samePage(blank, blank.slice()), true);
    assert.equal(samePage(blank, drawn), false);
    const board = {
      items: [
        { id: "a", transition: 0, duration: 1, pause: 0.2 },
        { id: "b", transition: 0.5, duration: 1, pause: 0 },
      ],
    };
    const plan = [
      { start: 0, draw: 0, end: 1.2 },
      { start: 1.2, draw: 1.7, end: 2.7 },
    ];
    const idx = cutIndex(board, plan, { start: 1.2, end: 1.7 });
    assert.equal(idx, 1);
    const updated = holdThenCut(board.items, idx);
    assert.equal(updated[0].pause, 0.7);
    assert.equal(updated[1].transition, 0);
  }

  // 6. Wave 1 & 2 helpers (computeTrimDuration, createsParentCycle, storyLines)
  {
    const { computeTrimDuration } = loadTs("workspace.tsx");
    // 50 px drag at 25 px/s = +2.00 s
    assert.equal(computeTrimDuration(2, 50, 25, 0, [], true), 4);
    // Floor at 0.1 s
    assert.equal(computeTrimDuration(0.5, -500, 100, 0, [], true), 0.1);
    // Snap within 6 px (target at 4.04s -> 4.04 - 0 = 4.04; delta 0.04s * 100 px/s = 4px < 6px)
    assert.equal(computeTrimDuration(2, 200, 100, 0, [4.04], false), 4.04);
    // Alt bypasses snapping
    assert.equal(computeTrimDuration(2, 200, 100, 0, [4.04], true), 4);

    const { createsParentCycle } = loadTs("professional.tsx");
    const chain = [
      { id: "a", parent: "" },
      { id: "b", parent: "a" },
      { id: "c", parent: "b" },
    ];
    assert.equal(createsParentCycle(chain, "a", "a"), true, "Direct self-link");
    assert.equal(createsParentCycle(chain, "a", "b"), true, "2-node cycle");
    assert.equal(createsParentCycle(chain, "a", "c"), true, "3-node transitive cycle");
    assert.equal(createsParentCycle(chain, "c", "a"), false, "Valid ancestor link");
    assert.equal(createsParentCycle(chain, "c", ""), false, "Independent");

    const { storyLines } = loadTs("workbench.tsx");
    const lines = storyLines("First short sentence. Second sentence is much longer than thirty nine characters in total.");
    assert.ok(lines.length >= 3, "storyLines should split and wrap");
    assert.ok(lines.every((l) => l.length <= 45), "wrapped lines should stay compact");
  }

  // 7. Static accessibility, theme contrast, and no-blocking-alert assertions
  {
    const indexHtml = fs.readFileSync("index.html", "utf8");
    const monitorHtml = fs.readFileSync("monitor.html", "utf8");
    const css = fs.readFileSync("style.css", "utf8");
    assert.match(indexHtml, /<html lang="en">/);
    assert.match(monitorHtml, /<html lang="en">/);
    assert.doesNotMatch(css, /\.file input\s*\{\s*display:\s*none/);
    assert.match(css, /\.tile:focus-within button/);
    assert.match(css, /label\.file:focus-within/);
    assert.match(css, /main\[data-theme="High contrast"\][\s\S]*:is\(small,span,b,strong,svg\)\s*\{color:#061325\}/);
    for (const sel of [".lesson", ".wave span", ".route10", ".runningExport"]) {
      assert.ok(
        css.includes('main[data-theme="Daylight"] ' + sel),
        "Missing Daylight override for " + sel,
      );
    }
    const uiFiles = [
      "studio.tsx",
      "studio-ui.tsx",
      "board-runtime.ts",
      "library-panel.tsx",
      "hand-panel.tsx",
      "project-hub.tsx",
      "export-modal.tsx",
      "inspector-panel.tsx",
      "timeline-bar.tsx",
      "atelier.tsx",
      "workbench.tsx",
      "professional.tsx",
      "direction.tsx",
      "trace.tsx",
      "templates.tsx",
      "workspace.tsx",
      "gap-review.tsx",
      "figures.tsx",
    ];
    for (const file of uiFiles) {
      const text = fs.readFileSync(file, "utf8");
      assert.doesNotMatch(text, /\balert\s*\(/, "Blocking alert() found in " + file);
    }
    const studio = fs.readFileSync("studio.tsx", "utf8");
    const projectHub = fs.readFileSync("project-hub.tsx", "utf8");
    const exportModal = fs.readFileSync("export-modal.tsx", "utf8");
    assert.ok(projectHub.includes('aria-modal="true"'), "ProjectHub/AboutModal must declare aria-modal");
    assert.ok(exportModal.includes('aria-modal="true"'), "ExportModal must declare aria-modal");
    assert.ok(studio.includes("isTextEntry"));
    assert.ok(studio.includes('e.key === "Backspace"'));
    assert.ok(studio.includes("e.shiftKey"));
    assert.ok(studio.includes("lastHistoryGroup"));
  }

  // 8. Extracted geometry, layer, audio-drag helpers & modularity checks
  {
    const {
      rectsIntersect,
      itemWorldBounds,
      nudgeItems,
      reorderZLayer,
    } = loadTs("studio-ui.tsx");
    assert.equal(
      rectsIntersect({ x1: 0, y1: 0, x2: 10, y2: 10 }, { x1: 5, y1: 5, x2: 15, y2: 15 }),
      true,
    );
    assert.equal(
      rectsIntersect({ x1: 0, y1: 0, x2: 10, y2: 10 }, { x1: 11, y1: 0, x2: 20, y2: 10 }),
      false,
    );
    const bounds = itemWorldBounds({ x: 100, y: 200, w: 60, h: 40, angle: 0 });
    assert.deepEqual(bounds, { x1: 70, y1: 180, x2: 130, y2: 220 });
    const rotBounds = itemWorldBounds({ x: 0, y: 0, w: 100, h: 20, angle: 90 });
    assert.ok(Math.abs(rotBounds.x2 - 10) < 1e-6 && Math.abs(rotBounds.y2 - 50) < 1e-6);

    const list = [
      { id: "a", x: 10, y: 20, locked: false },
      { id: "b", x: 10, y: 20, locked: true },
      { id: "c", x: 30, y: 40, locked: false },
    ];
    const nudged = nudgeItems(list, ["a", "b"], 5, -10);
    assert.equal(nudged[0].x, 15);
    assert.equal(nudged[0].y, 10);
    assert.equal(nudged[1].x, 10, "Locked item must not nudge");
    assert.equal(nudged[2].x, 30, "Unselected item must not nudge");

    const layers = [list[2], list[1], list[0]];
    const zMoved = reorderZLayer(list, layers, list[0], -1);
    assert.equal(zMoved.find((x) => x.id === "a").depth, 2);
    assert.equal(zMoved.find((x) => x.id === "b").depth, 1);

    const { computeAudioMove, computeAudioTrim } = loadTs("workspace.tsx");
    assert.equal(computeAudioMove(2, 100, 50), 4);
    assert.equal(computeAudioMove(1, -200, 50), 0);
    assert.equal(computeAudioTrim(2, 50, 50, 5), 3);
    assert.equal(computeAudioTrim(2, 500, 50, 4.5), 4.5);
    assert.equal(computeAudioTrim(0.5, -500, 50, 4.5), 0.1);

    const extracted = [
      "studio-ui.tsx",
      "board-runtime.ts",
      "library-panel.tsx",
      "hand-panel.tsx",
      "project-hub.tsx",
      "export-modal.tsx",
      "inspector-panel.tsx",
      "timeline-bar.tsx",
    ];
    for (const modFile of extracted) {
      assert.ok(fs.existsSync(modFile), "Missing extracted module: " + modFile);
    }
    const studioLines = fs.readFileSync("studio.tsx", "utf8").split("\n").length;
    assert.ok(studioLines < 3600, `studio.tsx expected < 3600 lines, got ${studioLines}`);
  }

  console.log(
    "Audit regression checks passed (deess parity, checkpoints budget/headroom, interchange, projects, gap-review, trim, parent cycles, storyLines, geometry/layer/audio helpers, modularity, a11y/themes)",
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
