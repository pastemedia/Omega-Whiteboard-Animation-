const { parentPort } = require("node:worker_threads");
const { convertPixels } = require("@visioncortex/vtracer");
parentPort.once("message", ({ rgba, width, height, options }) => {
  try {
    if (
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width < 1 ||
      height < 1 ||
      width * height > 4200000 ||
      rgba.length !== width * height * 4
    )
      throw Error("Invalid trace size");
    parentPort.postMessage({
      svg: convertPixels(rgba, width, height, options),
    });
  } catch (e) {
    parentPort.postMessage({ error: String(e) });
  }
});
