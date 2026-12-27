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
  const rtl = /^[\s\d\p{P}]*[\u0590-\u08ff]/u.test(text);
  ctx.direction = rtl ? "rtl" : "ltr";
  lines.forEach((s, i) => ctx.fillText(s, rtl ? w - 28 : 28, 132 + i * 200));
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
  const order = (p) => {
    const [x, y] = p
      .getAttribute("d")
      .match(/-?\d+(?:\.\d+)?/g)
      .map(Number);
    return Math.floor(y / 200) * w + (rtl ? w - x : x);
  };
  paths
    .sort((a, b) => order(a) - order(b))
    .forEach((p) => p.parentNode.appendChild(p));
  return { svg: new XMLSerializer().serializeToString(root), ratio: w / h };
}
