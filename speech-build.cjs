// Keep the generated Emscripten runtime in a dedicated local worker.
const fs = require("fs");
let src = fs.readFileSync("node_modules/vosk-browser/dist/vosk.js", "utf8");
let a = src.indexOf("var WorkerFactory = createBase64WorkerFactory('"),
  b = a < 0 ? -1 : src.indexOf("'", a) + 1,
  c = b < 0 ? -1 : src.indexOf("'", b),
  eol = c < 0 ? -1 : src.indexOf("\n", c);
if (a < 0 || b < 1 || c < 0) throw Error("Unexpected worker bundle");
const workerSrc = Buffer.from(src.slice(b, c), "base64").toString();
const modelPathRe = /const modelPath = storagePath[^;]+;/;
if (!modelPathRe.test(workerSrc))
  throw Error("Unexpected speech worker modelPath");
fs.writeFileSync(
  "dist/speech-worker.js",
  workerSrc.replace(
    modelPathRe,
    'const modelPath = storagePath + "/en-us-015";',
  ),
);
fs.writeFileSync(
  "dist/vosk.js",
  src.slice(0, a) +
    'function WorkerFactory(){return new Worker("./speech-worker.js")}\n' +
    (eol < 0 ? "" : src.slice(eol)),
);
