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
      svg: options.centre
        ? centreline(rgba, width, height, options)
        : convertPixels(rgba, width, height, options),
    });
  } catch (e) {
    parentPort.postMessage({ error: String(e) });
  }
});

// Zhang–Suen thinning followed by edge walks between endpoints and junctions.
// A white border keeps neighborhoods valid for writing touching the crop edge.
function centreline(rgba, width, height, opts) {
  const w = width + 2,
    h = height + 2,
    mask = new Uint8Array(w * h);
  const delta = [-w, 1 - w, 1, w + 1, w, w - 1, -1, -w - 1];
  // Summed area table for shadowed pages. Keep the user's global ink ceiling.
  const stride = width + 1,
    radius = Math.max(8, Math.round(Math.max(width, height) / 48));
  const sum = opts.adaptive ? new Uint32Array(stride * (height + 1)) : null;
  if (sum)
    for (let y = 0; y < height; y++) {
      let row = 0;
      for (let x = 0; x < width; x++) {
        const k = (y * width + x) * 4;
        row += Math.round(
          0.299 * rgba[k] + 0.587 * rgba[k + 1] + 0.114 * rgba[k + 2],
        );
        sum[(y + 1) * stride + x + 1] = sum[y * stride + x + 1] + row;
      }
    }
  function threshold(x, y) {
    if (!sum) return opts.threshold;
    const a = Math.max(0, x - radius),
      b = Math.min(width, x + radius + 1),
      c = Math.max(0, y - radius),
      d = Math.min(height, y + radius + 1);
    const mean =
      (sum[d * stride + b] -
        sum[d * stride + a] -
        sum[c * stride + b] +
        sum[c * stride + a]) /
      ((b - a) * (d - c));
    return Math.min(opts.threshold, mean * 0.91);
  }
  const active = new Int32Array(width * height);
  let activeCount = 0;
  for (let i = 0; i < width * height; i++) {
    const k = i * 4;
    const x = i % width,
      y = (i - x) / width;
    if (
      0.299 * rgba[k] + 0.587 * rgba[k + 1] + 0.114 * rgba[k + 2] <
      threshold(x, y)
    ) {
      const idx = (y + 1) * w + 1 + x;
      mask[idx] = 1;
      active[activeCount++] = idx;
    }
  }
  let changed = true;
  const dead = [];
  for (let pass = 0; changed && pass < 128; pass++) {
    changed = false;
    for (let phase = 0; phase < 2; phase++) {
      dead.length = 0;
      let write = 0;
      for (let idx = 0; idx < activeCount; idx++) {
        const i = active[idx];
        let n = 0,
          turns = 0;
        for (let k = 0; k < 8; k++) {
          const a = mask[i + delta[k]];
          n += a;
          if (a && !mask[i + delta[(k + 1) & 7]]) turns++;
        }
        if (n < 2 || n > 6 || turns !== 1) {
          active[write++] = i;
          continue;
        }
        const N = mask[i - w],
          E = mask[i + 1],
          S = mask[i + w],
          W = mask[i - 1];
        if (phase ? N * E * W || N * S * W : N * E * S || E * S * W) {
          active[write++] = i;
          continue;
        }
        dead.push(i);
      }
      if (dead.length) {
        for (let j = 0; j < dead.length; j++) mask[dead[j]] = 0;
        activeCount = write;
        changed = true;
      }
    }
  }
  const edges = new Uint8Array(mask.length),
    paths = [];
  function neighbours(i) {
    const dirs = [];
    for (let k = 0; k < 8; k++)
      if (
        mask[i + delta[k]] &&
        !(
          k % 2 &&
          (mask[i + delta[(k + 1) % 8]] || mask[i + delta[(k + 7) % 8]])
        )
      )
        dirs.push(k);
    return dirs;
  }
  const point = (i) => [(i % w) - 0.5, Math.floor(i / w) - 0.5];
  for (const loops of [false, true])
    for (let i = w; i < mask.length - w; i++) {
      if (!mask[i]) continue;
      const dirs = neighbours(i);
      if ((dirs.length === 2) !== loops) continue;
      for (const k of dirs) {
        if (edges[i] & (1 << k)) continue;
        const pts = [point(i)];
        let j = i,
          d = k,
          len = 0;
        while (!(edges[j] & (1 << d))) {
          edges[j] |= 1 << d;
          j += delta[d];
          edges[j] |= 1 << ((d + 4) % 8);
          len++;
          const a = neighbours(j);
          if (a.length !== 2 || j === i) {
            pts.push(point(j));
            break;
          }
          const next = a.find((v) => v !== (d + 4) % 8);
          if (next !== d) pts.push(point(j));
          d = next;
        }
        if (len < opts.dust) continue;
        let line = "M" + pts[0];
        for (let n = 1; n < pts.length - 1; n++) {
          const [x, y] = pts[n],
            [a, b] = pts[n + 1];
          line += opts.smooth
            ? "Q" + x + " " + y + " " + (x + a) / 2 + " " + (y + b) / 2
            : "L" + x + " " + y;
        }
        paths.push(
          '<path stroke="#192743" stroke-width="3" d="' +
            line +
            "L" +
            pts.at(-1) +
            '"/>',
        );
        if (paths.length > 6000)
          throw Error("Simplify the image or raise the dust filter");
      }
    }
  if (!paths.length) throw Error("No ink detected. Try a higher threshold.");
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 ' +
    width +
    " " +
    height +
    '">' +
    paths.join("") +
    "</svg>"
  );
}
