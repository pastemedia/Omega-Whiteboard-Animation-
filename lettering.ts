export const scripts = [
  "Noto Sans Arabic",
  "Noto Sans Bengali",
  "Noto Sans Devanagari",
  "Noto Sans Gujarati",
  "Noto Sans Gurmukhi",
  "Noto Sans Kannada",
  "Noto Sans Malayalam",
  "Noto Sans Meetei Mayek",
  "Noto Sans Oriya",
  "Noto Sans Tamil",
  "Noto Sans Telugu",
  "Noto Sans Thai",
];
// Shape entire lines before vectorization so Indic conjuncts and Arabic joins survive.
export async function handwriting(text, font) {
  const face = font.startsWith("Pen ") ? "Arial" : font;
  const c = document.createElement("canvas"),
    ctx = c.getContext("2d");
  const spec = '112px "' + face.replace(/["\\]/g, "") + '"';
  await document.fonts.load(spec, text);
  ctx.font = spec;
  const lines = text.split("\n"),
    w = Math.ceil(Math.max(...lines.map((s) => ctx.measureText(s).width)) + 56),
    h = lines.length * 200;
  if (w * h > 4200000 || w > 15000 || h > 15000)
    throw Error("Trace shorter lines or split the text into separate clips");
  c.width = w;
  c.height = h;
  ctx.font = spec;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "black";

  const directions = lines.map((s) => /^[\s\d\p{P}]*[\u0590-\u08ff]/u.test(s));
  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  const clusters = lines.map((s, i) => {
    ctx.direction = directions[i] ? "rtl" : "ltr";
    ctx.fillText(s, directions[i] ? w - 28 : 28, 132 + i * 200);
    return Array.from(
      segmenter.segment(s),
      ({ index, segment }) =>
        28 + ctx.measureText(s.slice(0, index + segment.length)).width,
    );
  });
  const svg = await window.ink.trace({
    width: w,
    height: h,
    rgba: new Uint8Array(ctx.getImageData(0, 0, w, h).data.buffer),
    options: {
      mode: "lineart",
      clustering: "bw",
      binaryThreshold: 165,
      filterSpeckle: 1,
      simplify: 1,
      optimize: 1,
    },
  });
  const root = new DOMParser().parseFromString(
    svg,
    "image/svg+xml",
  ).documentElement;
  root.setAttribute("viewBox", "0 0 " + w + " " + h);
  const paths = [...root.querySelectorAll("path")];
  if (!paths.length) throw Error("No strokes found");
  const coordRe = /(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)/;
  const keyed = paths.map((p) => {
    const m = coordRe.exec(p.getAttribute("d") || "");
    const x = m ? Number(m[1]) : 0,
      y = m ? Number(m[2]) : 0;
    const row = Math.max(0, Math.min(lines.length - 1, Math.floor(y / 200)));
    const dist = directions[row] ? w - x : x;
    // Delay floating dots and vowel marks until their base cluster.
    const end = clusters[row].findIndex((edge) => dist <= edge);
    const cluster = end === -1 ? clusters[row].length : end;
    const yy = y - row * 200;
    const mark = yy < 62 || yy > 143;
    return {
      p,
      key: row * 100000 + cluster * 4 + (mark ? 2 : 0) + dist / w,
    };
  });
  keyed
    .sort((a, b) => a.key - b.key)
    .forEach(({ p }) => p.parentNode.appendChild(p));
  return { svg: new XMLSerializer().serializeToString(root), ratio: w / h };
}
