// Dimensions are relative to the nib at the origin. Presets are mixable with
// every complexion, sleeve, writing tool and handedness.
const profiles = {
  "Fine liner": [0.96, 0.86, "slender"],
  "Broad palm": [1.13, 1.12, "wide"],
  "Studio grip": [1.06, 0.96, "smooth"],
  Compact: [0.89, 1.06, "round"],
  "Long fingers": [1.15, 0.86, "slender"],
  "Short fingers": [0.88, 1.16, "wide"],
  "Small palm": [0.81, 0.98, "smooth"],
  "Soft grip": [1.01, 1.08, "round"],
  Precision: [0.94, 0.9, "fine"],
  Weathered: [1.14, 0.97, "lined"],
  "Wide knuckles": [1.03, 1.17, "lined"],
  "Sketch grip": [1.08, 0.88, "fine"],
  Child: [0.74, 1.16, "round"],
  Girl: [0.78, 1.08, "round"],
  Boy: [0.81, 1.14, "round"],
  Teen: [0.91, 1, "smooth"],
  Adult: [1, 1, "smooth"],
  Woman: [1, 0.93, "slender"],
  Man: [1.08, 1.07, "wide"],
  "Older woman": [0.99, 0.96, "fine"],
  "Older man": [1.06, 1.08, "lined"],
};
for (const [i, key] of ["Petite", "Relaxed", "Tall", "Firm"].entries()) {
  for (const [j, shape] of [
    "fine",
    "lined",
    "slender",
    "round",
    "wide",
  ].entries())
    profiles[key + " " + shape] = [
      0.76 + 0.115 * i + 0.008 * j,
      0.89 + 0.06 * j,
      shape,
    ];
}
export const grips = {
  Hover: -0.52,
  Brace: 0.33,
  Relax: -0.24,
  Anchor: 0.72,
  Upright: 0.14,
  Balanced: 0,
  Loose: -0.65,
  Pinch: 0.95,
  Tripod: 0.4,
  Low: -0.35,
  Firm: 0.8,
  Extended: -0.9,
  Soft: -0.15,
  Close: 0.6,
  High: 0.2,
};
export const pens = Object.fromEntries(
  [
    "Plum",
    "Copper",
    "Coral",
    "Teal",
    "Clay",
    "Lilac",
    "Ochre",
    "Graphite",
    "Steel",
    "Indigo",
    "Scarlet",
    "Moss",
    "Amber",
    "Turquoise",
    "Orchid",
    "Cobalt",
    "Black",
  ].flatMap((v, i) =>
    ["Liner", "Chisel"].map((style, j) => [
      v + " " + style,
      [
        [
          "#68395d",
          "#bc7350",
          "#ff7b66",
          "#0b756c",
          "#ac4c37",
          "#ab97dc",
          "#cb8918",
          "#727478",
          "#bac7d2",
          "#4554ad",
          "#d73848",
          "#47844a",
          "#eba21f",
          "#0cafac",
          "#9448a5",
          "#276cdb",
          "#222534",
        ][i],
        j,
      ],
    ]),
  ),
);
import { paintGrip, photos, variants } from "./photo-grips";
const pick = (obj, k) => (Object.hasOwn(obj, k) ? obj[k] : undefined);
const pathCache = new Map();
function getPath(d) {
  let p = pathCache.get(d);
  if (!p) {
    p = new Path2D(d);
    pathCache.set(d, p);
  }
  return p;
}
const custom = new Map();
export function registerHand(src, image) {
  custom.set(src, image);
}
export function pruneHands(activeSrcs = new Set()) {
  for (const key of custom.keys())
    if (!activeSrcs.has(key)) custom.delete(key);
}
const sprite = new Image();
sprite.src = "./markers.png";
export const handTypes = [
  "Classic",
  ...Object.keys(profiles),
  "Photo 1",
  "Photo 2",
  "Photo 3",
  "Photo 4",
  ...photos,
  ...variants,
];
export const tones = [
  "#fff0dd",
  "#ffdfc6",
  "#f3bc90",
  "#e8ac86",
  "#d99a69",
  "#c88968",
  "#ad7050",
  "#995d40",
  "#834931",
  "#683e30",
  "#513127",
  "#fae8d3",
  "#efc4a4",
  "#dfac89",
  "#d6947b",
  "#c47f51",
  "#a06346",
  "#8c5945",
  "#794333",
  "#58382f",
  "#462d22",
  "#fae1cd",
  "#eed9c6",
  "#dfb38d",
  "#d3a784",
  "#be906d",
  "#b27458",
  "#9a654c",
  "#784f3c",
  "#50362a",
  "#311f19",
  "#392620",
];
export const cuffs = {
  Olive: "#838552",
  Denim: "#48679c",
  Plum: "#753663",
  Forest: "#34563d",
  Lime: "#b1d667",
  Maroon: "#783348",
  Cream: "#efe4cb",
  Apricot: "#f9b677",
  Ochre: "#cc7722",
  Stone: "#aea7a1",
  Black: "#222227",
  Sky: "#73bdf8",
  Rose: "#d96583",
  Fuchsia: "#bb358d",
  Ocean: "#13638d",
  Azure: "#178cdf",
  Sand: "#ceb897",
  Sage: "#aac8b6",
  Lavender: "#bac4eb",
  Ruby: "#aa1234",
  Pearl: "#dededa",
  Mint: "#8de4c9",
  Rust: "#bf5d35",
  Ink: "#152039",
  Cocoa: "#634033",
  Grass: "#71b868",
  Pine: "#1b6253",
  Lapis: "#263692",
  Violet: "#6f4eb7",
  Grape: "#704b7b",
  Wine: "#84304b",
  Honey: "#dfa84c",
  Citrus: "#ffa62d",
  Dusk: "#6f778e",
  Jade: "#118a71",
  Fog: "#afccda",
  Peach: "#ffa88e",
  Blush: "#efb8be",
  Turmeric: "#f1c719",
  Aquamarine: "#76d5c4",
  Coffee: "#8b6751",
  Iris: "#736ec4",
  Smoke: "#737985",
  Navy: "#354968",
  Teal: "#228882",
  Coral: "#d36e61",
  Mustard: "#d59c32",
  Lilac: "#9582cf",
  White: "#f5f5ef",
  Charcoal: "#414554",
};
export const polish = {
  Natural: "#ffffff40",
  Rose: "#df7584",
  Red: "#b83b46",
  Plum: "#803c61",
  Teal: "#147a76",
};
export function drawHand(ctx, x, y, project, size) {
  const {
    hand: tool,
    skin,
    profile = "Classic",
    side = "Right",
    sleeve = "Navy",
    nails = "Natural",
    accessory = "None",
    handSize = 100,
  } = project;
  if (tool === "Hidden") return;
  ctx.save();
  ctx.translate(x, y);
  let scale = (size * handSize) / 100;
  ctx.scale(side === "Left" ? -scale : scale, scale);
  ctx.rotate((project.wrist || 0) + ((project.gripAngle || 0) * Math.PI) / 180);
  const lift = project.liftAmount || 0;
  ctx.scale(1 + lift * 0.05, 1 + lift * 0.05);
  if (project.contact) {
    const shade = ctx.createRadialGradient(
      3,
      4 + lift * 6,
      0,
      3,
      4 + lift * 6,
      12 + lift * 4,
    );
    shade.addColorStop(0, "rgba(22,30,49," + (0.26 - lift * 0.15) + ")");
    shade.addColorStop(1, "rgba(22,30,49,0)");
    ctx.fillStyle = shade;
    ctx.fillRect(-18, -15, 42, 45);
  }
  if (project.gripBuild === "Slender") ctx.scale(0.95, 0.84);
  if (project.gripBuild === "Broad") ctx.scale(1.03, 1.13);
  if (project.gripBuild === "Short") ctx.scale(0.82, 0.91);
  if (project.erasing) {
    ctx.fillStyle = "#455366";
    ctx.fillRect(-28, -16, 78, 38);
    ctx.fillStyle = "#ffd180";
    ctx.fillRect(-28, -16, 78, 28);
    ctx.translate(12, 0);
  }
  if (
    paintGrip(
      ctx,
      profile,
      lift,
      project.bareWrist ? null : pick(cuffs, sleeve) || cuffs.Navy,
    )
  ) {
    ctx.restore();
    return;
  }
  if (profile === "Custom" && custom.has(project.customHand)) {
    const im = custom.get(project.customHand);
    if (!im.width || !im.height) {
      ctx.restore();
      return;
    }
    const k = 335 / Math.max(im.width, im.height);
    ctx.shadowColor = "#21161c40";
    ctx.shadowBlur = 4 + lift * 10;
    ctx.shadowOffsetY = 4 + lift * 10;
    ctx.drawImage(
      im,
      (-im.width * k * (project.nibX ?? 10)) / 100,
      (-im.height * k * (project.nibY ?? 42)) / 100,
      im.width * k,
      im.height * k,
    );
    ctx.restore();
    return;
  }
  if (profile.startsWith("Photo") && sprite.naturalWidth) {
    const n = Number(profile.slice(-1)) - 1;
    const [nx, ny] = [
      [37, 238],
      [9, 250],
      [30, 222],
      [11, 224],
    ][n] || [0, 0];
    if (project.contact) {
      ctx.shadowColor = "#261d2940";
      ctx.shadowOffsetY = 3 + lift * 10;
      ctx.shadowBlur = 4 + lift * 9;
    }
    const k = 0.55;
    ctx.drawImage(
      sprite,
      (n % 2) * 627,
      Math.floor(n / 2) * 627,
      627,
      627,
      -nx * k,
      -ny * k,
      627 * k,
      627 * k,
    );
    ctx.restore();
    return;
  }
  if (
    profile === "Classic" &&
    tool !== "Chalk" &&
    !pick(pens, tool) &&
    !pick(grips, project.hold)
  ) {
    classic(ctx, 0, 0, tool, skin, 1);
    ctx.restore();
    return;
  }
  let [length, breadth, shape] = pick(profiles, profile) || profiles.Adult;
  let old = ["fine", "lined"].includes(shape),
    round = shape === "round",
    wide = ["lined", "wide"].includes(shape);
  ctx.scale(length, length * breadth);
  ctx.lineCap = ctx.lineJoin = "round";
  function mark(d, fill = "", width = 1.65, color = "#312c38") {
    let p = getPath(d);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(p);
    }
    if (width) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke(p);
    }
  }
  let edge = "#442f3b80",
    shadow = "#3d182733";
  ctx.save();
  ctx.translate(4 + lift * 9, 6 + lift * 11);
  const shade = ctx.createRadialGradient(75, 25, 4, 75, 25, 88);
  shade.addColorStop(0, "#25152635");
  shade.addColorStop(1, "#25152600");
  ctx.fillStyle = shade;
  ctx.fillRect(-14, -64, 178, 178);
  ctx.restore();
  // Lower palm and fingers behind the barrel.
  mark(
    round
      ? "M39 18C47 -21 83 -20 114 13Q127 27 154 36L132 98L83 70Q55 62 39 38Z"
      : wide
        ? "M35 11Q43 -14 69 -15L96 -14Q109 -13 121 0L141 19L179 39L153 107L100 79Q76 71 57 55L36 29Z"
        : "M32 11Q41 -18 64 -18Q92 -26 119 4Q136 20 170 33L144 100L108 79Q71 70 45 38Z",
    skin,
  );
  mark("M62 32Q92 60 123 61L156 80L148 96L104 76Q65 59 62 32", shadow, 0);
  ctx.save();
  const curl = (project.grip || 0) * 0.055 - lift * 0.09;
  ctx.translate(84, 31);
  ctx.rotate(curl);
  ctx.translate(-84, -31);
  mark("M89 49Q68 54 52 39Q45 31 52 26Q57 21 66 27L90 32", skin);
  ctx.translate(0, curl * 14);
  mark("M84 37Q56 41 41 24Q36 12 49 10L76 13", skin);
  ctx.translate(0, curl * 10);
  mark("M69 26Q44 29 32 15Q24 2 38 -3L73 -2", skin);
  ctx.restore();
  ctx.save();
  const pressure = (project.grip || 0) + (pick(grips, project.hold) || 0);
  ctx.rotate(-0.38 + pressure * 0.035 - lift * 0.06);
  if (Object.hasOwn(pens, tool)) {
    const [color, broad] = pens[tool];
    mark(broad ? "M0 0L4 -5H18V5H0Z" : "M0 0L12 -2H20V2H12Z", "#252532");
    ctx.scale(1, broad ? 1.22 : 0.69);
    mark("M12-3L24-8H146Q158 0 146 8H24L12 3Z", color);
    mark("M27 -5H138", "", "2", "#ffffff99");
    mark("M120-8V8M126-8V8", "", 2, "#232539");
  } else if (tool === "Chalk") {
    mark("M0 -4Q-2 0 0 5L94 7Q99 0 94 -7Z", "#f9f4df", 1.4, "#a49578");
    mark("M2 3L91 5", "", 2, "#d4c8a8");
  } else if (tool === "Brush") {
    mark("M0 0Q23 -17 36 -6V6Q19 13 0 0Z", "#493846");
    mark("M32-7L154-4Q162 0 154 4L32 7Z", "#a4583c");
    mark("M32-8H59V8H32Z", "#c5cddb");
  } else if (tool === "Fountain") {
    mark("M0 0L23-8L36 0L23 8Z", "#e5bd70");
    mark("M0 0H19");
    mark("M28-8H147Q165 0 147 8H28Z", "#203454");
    mark("M37-8V8M130-8V8", "", 3, "#ffd375");
  } else if (tool === "Pencil") {
    mark("M0 0L18 -5H151V5H18Z", "#ffca50");
    mark("M0 0L18 -5V5Z", "#f1ce9e");
    mark("M0 0L6 -2V2Z", "#222536", 0);
    mark("M18 1H145", "", 1.3, "#ad6a22");
    mark("M145 -5H156Q162 0 156 5H145Z", "#e88b79");
    mark("M137 -6H147V6H137Z", "#c4c5c3");
  } else if (tool === "Marker") {
    mark("M0 0L4 -3H17V3H4Z", "#252634");
    mark("M10 -4L25 -9H133Q144 0 133 9H25L10 4Z", "#34465f");
    mark("M36 -5H129", "", 2.2, "#93a7ba");
    mark("M119 -9H133Q144 0 133 9H119Z", "#218d89");
  } else {
    mark("M0 0L20 -5H145Q155 0 145 5H20Z", "#278d86");
    mark("M0 0L20 -5V5Z", "#cbd4dc");
    mark("M101 -7H141V-3H103Z", "#d8e8eb");
    mark("M25 -3H87", "", 1.5, "#9ee3cb");
  }
  ctx.restore();
  ctx.save();
  ctx.translate(87, 3);
  ctx.rotate(-pressure * 0.053);
  ctx.translate(-87, -3);
  // Index curls over pen, thumb presses into the grip.
  mark(
    round
      ? "M92 7Q77 -20 63 -22Q43 -25 25 -12C14 -5 19 7 31 6L58 0L76 18"
      : wide
        ? "M99 3L78 -17Q67 -30 51 -23L23 -12Q9 -5 24 6Q34 11 53 -2L72 18"
        : "M98 4Q74 -24 64 -25Q52 -28 24 -12Q12 -6 19 1Q24 8 37 3L55 -4L73 13",
    skin,
  );
  mark("M28 4Q49 -2 54 -8L72 8L74 17L54 1L37 8Z", shadow, 0);
  mark("M40 -16Q58 -27 70 -19", "", 2, "#ffffff5c");
  ctx.restore();
  ctx.save();
  ctx.translate(88, 29);
  ctx.rotate(pressure * 0.041);
  ctx.translate(-88, -29);
  mark(
    "M94 38Q70 42 54 23L33 18Q20 17 20 8Q19 -3 35 -4L59 -3Q73 -3 85 8L104 20",
    skin,
  );
  mark(
    "M25 3Q31 -1 43 1Q48 5 43 12Q31 14 25 10Q23 6 25 3Z",
    pick(polish, nails),
    1,
    edge,
  );
  mark("M50 2q3 4 0 9M56 3q3 4 0 7M69 -16l-5 6M75 -12l-5 6", "", 1, edge);
  mark("M36 17Q51 17 55 21Q72 37 92 38Q67 42 53 26Z", shadow, 0);
  ctx.restore();
  if (shape === "slender" || shape === "fine")
    mark("M28 5q5 -3 11 -2", "", 1.6, "#ffffff90");
  if (profile === "Teen") mark("M92 12l1 1m6 4l1 1m-7 1l1 1", "", 1.8, edge);
  if (old)
    mark(
      "M80 -8l-6 6M83 -5l-4 5M59 25l-2 4M64 27l-3 4M89 17q14 15 31 15M101 11q12 12 24 14M92 48q18 3 28 15M98 54l12 6M128 33l-9 19",
      "",
      1.25,
      edge,
    );
  if (wide)
    mark(
      "M109 10l5 5M115 11l5 5M121 14l5 5M112 19l4 4M121 22l4 4",
      "",
      1,
      edge,
    );
  ctx.save();
  if (round) ctx.translate(-12, -6);
  if (accessory === "Beads")
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.translate(145 - i * i * 0.6, 29 + 8 * i);
      mark(
        "M-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0",
        i % 2 ? "#197c77" : "#eeb659",
      );
      ctx.restore();
    }
  if (accessory === "Bangles")
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(-i * 6, -i * 3);
      mark("M144 29Q140 60 116 86", "", 4, i % 2 ? "#ad3853" : "#edab2c");
      ctx.restore();
    }
  if (accessory === "Band")
    mark("M134 23L148 30Q142 65 119 87L106 80Q127 56 134 23Z", "#ecb348");
  if (accessory === "Watch") {
    mark("M134 24L150 31Q144 62 119 88L105 80Q127 56 134 24Z", "#364059");
    mark("M122 55a13 13 0 1 0 26 0a13 13 0 1 0 -26 0", "#f4f7f8", 3);
    mark("M136 46L135 55L141 58");
  }
  ctx.restore();
  let u = round ? -13 : 0;
  ctx.translate(u, 0);
  mark(
    "M156 24L217 54L180 128L121 96Q149 69 156 24Z",
    pick(cuffs, sleeve) || cuffs.Navy,
  );
  if (["Woven", "Twin stripe", "Check"].includes(project.stitch)) {
    ctx.save();
    ctx.clip(getPath("M156 24L217 54L180 128L121 96Q149 69 156 24Z"));
    const thread = "#fff6cfbf";
    mark("M171 29Q162 76 134 104M177 29Q168 77 140 107", "", 3, thread);
    if (project.stitch === "Woven") {
      for (let j = 0; j < 7; j++) {
        ctx.save();
        ctx.translate(182 - j * 5, 42 + j * 11);
        mark("M0 0L6-3L9 3L3 6Z", j % 2 ? "#ef8966" : "#f5ce72", 1, thread);
        ctx.restore();
      }
    }
    if (project.stitch === "Check") {
      for (let j = 0; j < 7; j++)
        mark(
          "M115 " + (20 + 14 * j) + "l100 47M" + (140 + 14 * j) + " 18l-52 113",
          "",
          2,
          thread,
        );
    }
    ctx.restore();
  }
  mark("M166 30Q159 71 132 101M165 68l25 -6M159 83l15 12", "", 1.6, edge);
  ctx.restore();
}
function classic(ctx, x, y, style, skin, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#26334b";
  function path(d, fill) {
    let p = getPath(d);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(p);
    }
    ctx.stroke(p);
  }
  path(
    "M28 3Q53 -22 84 -11L126 16Q144 31 166 38L141 108L86 77Q64 74 40 49L21 24Z",
    skin,
  );
  path(
    "M0 0L12 -12L112 -40Q126 -42 125 -29L15 3Z",
    style === "Pencil" ? "#ffbd4b" : style === "Marker" ? "#334666" : "#168c80",
  );
  path("M0 0L12 -12L15 3Z", "#ede3ce");
  path(
    "M53 16Q27 16 20 0Q16 -8 27 -12L56 -18Q72 -20 92 0M78 26Q46 30 35 18Q27 6 44 2L64 0L48 -4",
    skin,
  );
  path("M40 22Q47 41 78 40M52 42Q65 57 88 55", null);
  path("M145 25L202 49L170 137L119 106Z", "#34445e");
  ctx.restore();
}
