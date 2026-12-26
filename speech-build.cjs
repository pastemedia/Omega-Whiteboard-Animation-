// Keep the generated Emscripten runtime in a dedicated local worker.
const fs = require("fs");
let src = fs.readFileSync("node_modules/vosk-browser/dist/vosk.js", "utf8");
let a = src.indexOf("var WorkerFactory = createBase64WorkerFactory('"),
  b = src.indexOf("'", a) + 1,
  c = src.indexOf("'", b);
if (a < 0) throw Error("Unexpected worker bundle");
fs.writeFileSync(
  "dist/speech-worker.js",
  Buffer.from(src.slice(b, c), "base64")
    .toString()
    .replace(
      /const modelPath = storagePath[^;]+;/,
      'const modelPath = storagePath + "/en-us-015";',
    ),
);
fs.writeFileSync(
  "dist/vosk.js",
  src.slice(0, a) +
    'function WorkerFactory(){return new Worker("./speech-worker.js")}\n' +
    src.slice(src.indexOf("\n", c)),
);
