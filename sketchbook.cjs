// A small cast with repeatable silhouettes. All lengths are in board units.
const black = "#243147",
  paper = "#ffffff",
  gold = "#ffcf69",
  mint = "#8fdfcd",
  sky = "#b1d8fb",
  rose = "#ffae96",
  lav = "#c4baf3",
  slate = "#485773";
const path = (d, fill = "none", width = 2.6) =>
  `<path d="${d}" fill="${fill}" stroke-width="${width}"/>`;
const dot = (x, y, r, fill = paper, width = 2.4) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke-width="${width}"/>`;
const box = (x, y, w, h, fill = paper, r = 3) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${r}" ry="${r}"/>`;
const at = (body, x = 0, y = 0, s = 1, angle = 0, mirror = false) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${mirror ? -s : s} ${s})">${body}</g>`;
const art = (body, view) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" stroke="${black}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" fill="none">${body}</svg>`;
const cast = [
  ["Maya", "woman adult bun teacher", mint, "#f8c698", slate],
  ["Leo", "man adult curly hair", gold, "#b97850", black],
  ["Ira", "girl child kid braids", rose, "#e6a276", "#533941"],
  ["Sam", "boy child kid cap", sky, "#ffd5ae", "#71473a"],
  ["Noor", "woman adult headscarf hijab", lav, "#df9967", mint],
  ["Theo", "man adult beard", mint, "#925637", "#352b38"],
  ["Ana", "woman senior grandmother glasses", gold, "#ffdcbd", "#e7ecf2"],
  ["Dev", "man senior grandfather turban", sky, "#d99560", "#e8edf2"],
];
const moods = [
  "Happy",
  "Sad",
  "Angry",
  "Surprised",
  "Worried",
  "Laughing",
  "Thinking",
  "Sleepy",
  "Winking",
  "Confused",
];
const mouth = [
  "M-8 12Q0 21 9 11",
  "M-7 17Q0 10 7 17",
  "M-7 16L7 13",
  "M-5 16a5 6 0 1 0 10 0a5 6 0 1 0 -10 0",
  "M-8 17Q-4 12 0 15T8 14",
  "M-11 10Q0 13 11 9Q4 27 -7 19Z",
  "M-1 15L8 14",
  "M-5 15q5 3 10 0",
  "M-8 12Q2 20 10 9",
  "M-7 17Q-4 12 7 14",
];
function face(i, m, cfg = {}) {
  const [, , coat, skin, hair] = cfg.palette || cast[i];
  let back = [
    dot(13, -29, 15, hair) + path("M6 -34q9 -5 15 4", "none", 1.6),
    path(
      "M-25 7Q-38 2 -31 -10Q-40 -21 -25 -25Q-23 -37 -10 -32Q1 -42 10 -33Q25 -37 25 -25Q39 -22 31 -10Q38 0 24 9Z",
      hair,
    ),
    [-1, 1]
      .map((k) =>
        at(
          dot(28, 0, 9, hair) +
            dot(31, 12, 8, hair) +
            dot(32, 23, 7, hair) +
            path("M31 30L25 37L37 37Z", gold),
          0,
          0,
          1,
          0,
          k < 0,
        ),
      )
      .join(""),
    "",
    path(
      "M-35 36Q-29 17 -30 -3Q-33 -36 0 -36Q32 -35 30 1L37 39L9 47L-19 43Z",
      hair,
    ),
    "",
    dot(-22, -17, 13, hair) + dot(22, -17, 13, hair),
    "",
  ][cfg.haircut ?? i];
  let s =
    back +
    dot(-23, 4, 6, skin) +
    dot(23, 4, 6, skin) +
    path(
      "M-23 -4Q-23 -26 0 -25Q25 -25 23 0C24 17 14 26 0 26Q-24 25 -23 -4Z",
      skin,
    );
  s += [
    path("M-24 1Q-34 -33 1 -30Q32 -31 24 2Q15 -6 11 -20Q0 -7 -24 1Z", hair) +
      path("M-14 -13Q-7 -15 -3 -21", "#fff", 1),
    path(
      "M-24 -2Q-32 -12 -22 -19Q-19 -31 -8 -25Q-2 -34 8 -26Q24 -29 23 -17Q34 -11 24 -1L18 -13Q12 -8 7 -15Q0 -9 -6 -14Q-11 -8 -18 -12Z",
      hair,
    ),
    path("M-24 0Q-32 -30 0 -29Q31 -29 24 0Q8 -6 1 -19Q-8 -6 -24 0Z", hair) +
      path("M0 -27v8"),
    path("M-25 -3Q-29 -33 1 -32Q23 -31 25 -9Z", coat) +
      path("M-23 -8Q18 -17 37 -10Q36 -5 20 -5L-23 -4Z", gold) +
      path("M0 -30Q9 -24 9 -13"),
    path(
      "M-30 0Q-24 -29 1 -30Q27 -29 30 1Q27 26 -10 40L-25 33Q16 26 21 -1Q4 -7 -4 -18Q-13 -7 -22 -3Q-23 14 -10 21Q-30 17 -30 0Z",
      hair,
    ),
    path(
      "M-23 -1Q-33 -23 -13 -26Q11 -28 20 -35Q36 -18 23 0L17 -15Q-2 -9 -16 -15Z",
      hair,
    ) +
      path(
        "M-22 6Q-20 13 -11 14Q0 2 12 14Q21 12 22 5Q22 31 0 32Q-22 31 -22 6Z",
        hair,
      ) +
      path("M-11 19Q0 4 11 19Q-2 27 -11 19Z", skin, 1.6),
    path("M-24 1Q-33 -32 -3 -30Q29 -33 24 -1Q8 -3 2 -18Q-9 -6 -24 1Z", hair),
    path(
      "M-23 6Q-17 14 -9 10L10 10Q17 15 23 5Q21 31 0 35Q-24 28 -23 6Z",
      hair,
    ) +
      path("M-25 -1Q-38 -36 0 -36Q35 -35 25 0L0 -12Z", coat) +
      path("M-25 -8Q-4 -15 11 -33M-24 -16L-3 -31M10 -23L25 -11"),
  ][cfg.haircut ?? i];
  for (const k of [-1, 1]) {
    let brow =
      m === 2
        ? "M6 -4L16 -9"
        : [1, 4].includes(m)
          ? "M6 -10L16 -5"
          : m === 3 || ([6, 9].includes(m) && k === 1)
            ? "M5 -10Q11 -16 17 -10"
            : "M6 -6Q11 -9 16 -6";
    let eye = cfg.blink
      ? path("M6 2Q10 5 15 2")
      : m === 5 || (m === 8 && k === 1)
        ? path("M6 3Q10 -3 15 3")
        : m === 7
          ? path("M6 2Q10 7 15 2")
          : dot(
              (m === 6 ? 10 + k * 2 : 10) + k * (cfg.gaze || 0),
              m === 6 ? 0 : 2,
              m === 3 ? 3 : 2,
              black,
              1,
            );
    s += at(path(brow, "none", 1.9) + eye, 0, 0, 1, 0, k < 0);
  }
  s +=
    path("M0 3l-2 5h4", "none", 1.6) +
    at(
      cfg.viseme && Object.hasOwn(lips, cfg.viseme)
        ? articulation(cfg.viseme)
        : cfg.open
          ? path(
              "M-7 12Q0 10 7 12Q5 " +
                (14 + cfg.open) +
                " -5 " +
                (14 + cfg.open) +
                "Z",
              black,
              1.5,
            )
          : path(mouth[m], m === 5 ? paper : m === 3 ? black : "none", 2.2),
      0,
      i === 5 ? 2 : 0,
    );
  if (!cfg.eyewear && (i === 6 || i === 7 || cfg.age === "Senior"))
    s +=
      dot(-11, 2, 8, "none", 1.9) +
      dot(11, 2, 8, "none", 1.9) +
      path(
        "M-3 1h6M-19 2l-5 -2M19 2l5 -2M-18 13l4 -1M18 13l-4 -1",
        "none",
        1.6,
      );
  if (cfg.age === "Senior")
    s += path("M-20 11l-4 3M20 11l4 3M-12 13l-3 5M12 13l3 5", "none", 1.4);
  if (m === 1) s += path("M-15 9q-8 10 0 10q7 0 0 -10Z", sky, 1.4);
  if (cfg.eyewear === "Round" || cfg.eyewear === "Square") {
    s +=
      (cfg.eyewear === "Round"
        ? dot(-11, 2, 9, "none") + dot(11, 2, 9, "none")
        : box(-21, -5, 18, 14, "none", 3) + box(3, -5, 18, 14, "none", 3)) +
      path("M-3 2H3M-21 0L-26-2M21 0L26-2");
  }
  if (cfg.details === "Freckles")
    for (let x of [-17, -13, -9, 9, 13, 17])
      s += dot(x, 9 + (x % 3), 0.85, "#8e5843", 0);
  if (cfg.details === "Moustache")
    s += path("M0 8Q-6 5-13 12Q-5 14 0 10Q5 14 13 12Q6 5 0 8", hair, 1);
  return s;
}
// Each arm runs from shoulder through elbow to the hand. The sleeve narrows at the wrist.
function limb(a, b, c, r, t, fill) {
  function edge(p, q, v) {
    let x = q[0] - p[0],
      y = q[1] - p[1],
      l = Math.hypot(x, y) || 1;
    return [(-y * v) / l, (x * v) / l];
  }
  let u = edge(a, b, r),
    w = edge(a, c, (r + t) / 2),
    v = edge(b, c, t);
  let pt = (p, n, k) => p.map((x, i) => +(x + n[i] * k).toFixed(2)).join(" ");
  let mid = (a, b) => a.map((n, i) => (n + b[i]) / 2),
    d = mid(a, b),
    e = mid(b, c);
  return path(
    "M" +
      pt(a, u, 1) +
      " L" +
      pt(d, u, 1) +
      " Q" +
      pt(b, w, 1) +
      " " +
      pt(e, v, 1) +
      " L" +
      pt(c, v, 1) +
      " " +
      pt(c, v, -1) +
      " " +
      pt(e, v, -1) +
      " Q" +
      pt(b, w, -1) +
      " " +
      pt(d, u, -1) +
      " L" +
      pt(a, u, -1) +
      " Q" +
      pt(a, [u[1] * -1.6, u[0] * 1.6], 1) +
      " " +
      pt(a, u, 1) +
      "Z",
    fill,
  );
}
const rest = [-36, 70, -34, 99],
  hip = [-49, 65, -25, 82],
  up = [-48, 27, -60, 0],
  hold = [-38, 77, -12, 77],
  desk = [-42, 78, -15, 95];
const moves = {
  Waving: [0, hip, [50, 51, 55, 16], "hello greeting hi"],
  Pointing: [0, rest, [53, 43, 86, 35], "present teaching show"],
  Celebrating: [5, up, [49, 25, 61, -4], "joy victory success cheering"],
  Thinking: [6, [-40, 81, 6, 78], [41, 83, 12, 29], "decision idea curious"],
  Shrugging: [
    9,
    [-46, 63, -64, 36],
    [46, 63, 64, 36],
    "unsure question confused",
  ],
  Walking: [0, [-39, 73, -58, 89], [46, 64, 60, 50], "stroll travel"],
  Running: [0, [-50, 65, -37, 87], [46, 62, 61, 36], "jog sport exercise"],
  Standing: [0, hip, [49, 65, 25, 82], "confident hero proud"],
  Crying: [1, [-46, 50, -23, 12], [37, 69, 39, 97], "sad tears upset"],
  Shocked: [3, [-45, 53, -27, 13], [45, 53, 27, 13], "surprise scared"],
  Folding: [
    2,
    [-38, 73, 20, 65],
    [36, 72, -19, 59],
    "crossed arms angry annoyed",
  ],
  Stretching: [7, up, [48, 27, 60, 0], "yawn sleepy morning"],
  Reading: [0, [-36, 78, -36, 67], [36, 78, 36, 67], "book studying school"],
  Working: [6, desk, [42, 78, 15, 95], "laptop computer typing office remote"],
  Calling: [0, hip, [46, 60, 30, 13], "smartphone phone talking"],
  Photographing: [
    8,
    [-43, 59, -27, 28],
    [43, 59, 27, 28],
    "camera travel photo tourist",
  ],
  Shopping: [0, rest, [40, 70, 43, 88], "bag retail market groceries"],
  Winning: [5, hold, [38, 77, 12, 77], "trophy prize award winner"],
  Painting: [
    0,
    [-40, 72, -26, 67],
    [50, 60, 54, 35],
    "art artist brush palette",
  ],
  Gardening: [0, hold, [38, 77, 12, 77], "plant seedling pot environment"],
  Teaching: [0, hip, [55, 58, 72, 40], "teacher pointer lesson classroom"],
  Drinking: [7, rest, [45, 60, 17, 53], "tea coffee cup break"],
};
Object.assign(moves, {
  Talking: [0, hip, [42, 70, 63, 42], "speech conversation"],
  Sitting: [0, desk, [42, 76, 20, 96], "chair rest"],
  Presenting: [0, rest, [45, 62, 67, 53], "explain lecture"],
  Listening: [6, rest, [48, 48, 29, 6], "sound hear"],
  Dancing: [5, up, [51, 52, 75, 72], "music dance"],
  Praying: [7, [-38, 74, -6, 51], [38, 74, 6, 51], "greeting namaste"],
  Waiting: [4, rest, [36, 70, 36, 100], "queue"],
  Greeting: [0, [-43, 48, -56, 12], [41, 68, 24, 84], "hello"],
  Exercise: [0, [-49, 44, -78, 44], [49, 44, 78, 44], "fitness"],
  Meditating: [7, [-40, 70, -65, 61], [40, 70, 65, 61], "relax"],
  Balancing: [6, [-46, 50, -72, 32], [46, 50, 72, 32], "balance"],
  Clapping: [5, [-37, 68, -7, 57], [37, 68, 7, 57], "applause"],
  Carrying: [0, [-44, 74, -32, 76], [44, 74, 32, 76], "parcel box"],
  Writing: [6, desk, [45, 69, 9, 85], "letter notes"],
});
// Each rotation is relative to its parent. Keep both segment lengths fixed.
// Analytic two segment inverse kinematics. Clamp unreachable targets to the reach annulus.
function solve({ root, joint, end, side, leg }, target) {
  const [a, b] = root,
    [x, y] = joint,
    [u, v] = end;
  const l1 = Math.hypot(x - a, y - b),
    l2 = Math.hypot(u - x, v - y);
  if (!l1 || !l2) return {};
  const dx = target[0] - a,
    dy = target[1] - b;
  const c = Math.max(
    -1,
    Math.min(1, (dx * dx + dy * dy - l1 * l1 - l2 * l2) / (2 * l1 * l2)),
  );
  const sign =
    Math.sign((x - a) * (v - y) - (y - b) * (u - x)) ||
    (side === "Left" ? 1 : -1);
  const beta = Math.acos(c) * sign;
  const alpha =
    Math.atan2(dy, dx) -
    Math.atan2(l2 * Math.sin(beta), l1 + l2 * Math.cos(beta));
  const angle = (t) =>
    Math.round((Math.atan2(Math.sin(t), Math.cos(t)) * 1800) / Math.PI) / 10;
  const base = Math.atan2(y - b, x - a);
  return {
    [side + (leg ? "Hip" : "Shoulder")]: angle(alpha - base),
    [side + (leg ? "Knee" : "Elbow")]: angle(
      beta - Math.atan2(v - y, u - x) + base,
    ),
  };
}
function bend(root, joint, end, angles, side, parent, child) {
  const turn = ([x, y], [a, b], deg) => {
    const t = (deg * Math.PI) / 180;
    return [
      a + (x - a) * Math.cos(t) - (y - b) * Math.sin(t),
      b + (x - a) * Math.sin(t) + (y - b) * Math.cos(t),
    ];
  };
  const first = angles[side + parent] || 0,
    second = angles[side + child] || 0;
  const pivot = turn(joint, root, first);
  return [pivot, turn(turn(end, root, first), pivot, second)];
}
function pose(cfg, f) {
  const keys = cfg.poses || [];
  if (!keys.length) return cfg.bones || {};
  const hi = keys.findIndex((k) => k.at >= f);
  if (hi <= 0) return keys[hi < 0 ? keys.length - 1 : 0].bones;
  const a = keys[hi - 1],
    b = keys[hi],
    u = (f - a.at) / (b.at - a.at),
    v = u * u * (3 - 2 * u);
  return Object.fromEntries(
    [...new Set([...Object.keys(a.bones), ...Object.keys(b.bones)])].map(
      (k) => [k, (a.bones[k] || 0) * (1 - v) + (b.bones[k] || 0) * v],
    ),
  );
}
const lips = {
  X: "M-6 12Q0 14 6 12",
  A: "M-7 12H7Q0 15 -7 12Z",
  B: "M-8 11H8Q7 17 0 16Q-7 17 -8 11Z",
  C: "M-8 11Q0 9 8 11Q0 23 -8 11Z",
  D: "M-7 11Q0 8 7 11C9 25 -9 25 -7 11Z",
  E: "M-5 13C-5 7 5 7 5 13C5 21 -5 21 -5 13Z",
  F: "M-3 13C-3 9 3 9 3 13C3 17 -3 17 -3 13Z",
  G: "M-7 11L7 10L4 15L-5 14Z",
  H: "M-7 12Q0 9 7 12Q0 21 -7 12Z",
};
function articulation(v) {
  return (
    path(
      lips[v],
      v === "X" ? "none" : ["B", "G"].includes(v) ? paper : black,
      1.6,
    ) +
    (v === "H"
      ? dot(0, 14, 2, rose, 0)
      : v === "D" || v === "C"
        ? '<path d="M-4 12H4" stroke="#fff" stroke-width="1.4"/>'
        : "")
  );
}
function person(i, action, cfg = {}) {
  let [m, left, right] = moves[action],
    [, , coat, skin] = cfg.palette || cast[i],
    child = cfg.age ? cfg.age === "Child" : i === 2 || i === 3;
  m = cfg.mood ?? m;
  const stride = cfg.stride ?? 1;
  const bones = { ...cfg.bones };
  if (action === "Waving")
    bones.RightElbow = (bones.RightElbow || 0) + stride * 15;
  const run = action === "Running",
    walk = action === "Walking";
  let s =
    action === "Sitting"
      ? box(-38, 55, 75, 64, sky) +
        path("M-33 119v62M32 119v62M-43 119H43", "none", 5)
      : "";
  for (let k of [-1, 1]) {
    let knee = run
      ? k < 0
        ? [-22, 145]
        : [52, 113]
      : walk
        ? [k * (14 + 14 * stride), 136 - Math.max(0, k * stride) * 8]
        : [k * 14, 138];
    let foot = run
      ? k < 0
        ? [-66, 131]
        : [41, 160]
      : walk
        ? [k * (16 + 24 * stride), 172 - 14 * Math.max(0, -k * stride)]
        : [k * 17, 172];
    if (walk && cfg.gait && cfg.walkPhase != null) {
      const cycle = (cfg.walkPhase + (k > 0 ? 0.5 : 0)) % 1;
      const swing = cycle < 0.5 ? 0 : Math.sin((cycle - 0.5) * Math.PI * 2);
      const u = (cycle - 0.5) * 2;
      const x = cycle < 0.5 ? 22 - 88 * cycle : -22 + 44 * u * u * (3 - 2 * u);
      foot = [x + k * 5, 172 - 14 * swing];
      knee = [(foot[0] + k * 12) / 2 + 17 * swing, 135 - 9 * swing];
    }
    if (action === "Sitting") {
      knee = [k * 29, 115];
      foot = [k * 29, 165];
    }
    const side = k < 0 ? "Left" : "Right";
    if (run)
      bones[side + "Hip"] = (bones[side + "Hip"] || 0) + k * (1 - stride) * 32;
    const chain = {
      side,
      root: [k * 12, 97],
      joint: knee,
      end: foot,
      leg: true,
    };
    [knee, foot] = bend([k * 12, 97], knee, foot, bones, side, "Hip", "Knee");
    cfg.handles?.push({ ...chain, tip: foot });
    s +=
      limb([k * 12, 97], knee, foot, 12, 8, slate) +
      at(
        path(
          "M-9 -4Q0 1 9 -4Q25 0 23 8L-9 9Z",
          { Ink: slate, Coral: rose, Gold: gold, Mint: mint }[cfg.shoes] ||
            paper,
        ) + path("M-7 5h29M12 0l-2 2", "none", 1.5),
        ...foot,
        1,
        run && k < 0 ? 65 : walk && !cfg.gait && k < 0 ? 24 : 0,
        k < 0 && !walk && !run,
      );
  }
  s += path("M-23 49Q-26 28 0 32Q26 29 23 48L28 102Q-2 109 -28 102Z", coat);
  s += path("M-10 19V32Q0 46 10 32V19Z", skin);
  s += [
    path("M-15 33L-8 50L0 40L8 50L15 33M0 40v53"),
    path("M-22 60Q0 65 23 60M-22 68Q0 73 23 68"),
    path("M-16 36L-14 55H14L16 36M-12 65H12V81Q0 94 -12 81Z", sky),
    path("M0 53L5 62L16 64L8 72L10 83L0 77L-10 83L-8 72L-16 64L-5 62Z", gold),
    path("M-25 87Q0 95 25 87M-26 94Q0 102 26 94"),
    path("M-13 33L0 57L13 33M0 57V99M7 64H20V77H7Z"),
    path("M-17 35Q0 71 17 35M0 54V98") + dot(0, 65, 2) + dot(0, 77, 2),
    path("M-15 33L-3 51L-9 89L0 96L9 89L3 51L15 33", rose),
  ][cfg.outfit ?? i];
  if (cfg.uniform === "Clinic")
    s +=
      path("M-18 35C-29 74 21 78 17 35M0 65V88H12", "none", 3) +
      dot(13, 88, 5, slate);
  if (cfg.uniform === "Studio")
    s +=
      path("M-17 35L-14 51H14L17 35H20L18 54L26 99H-26L-18 54L-20 35Z", slate) +
      box(-12, 67, 24, 17, mint) +
      path("M-6 68L-10 58M6 68L10 55", gold, 3);
  if (cfg.uniform === "Site")
    s +=
      path("M-18 33L-8 38L-10 100L-27 100ZM18 33L8 38L10 100L27 100Z", gold) +
      path("M-23 73H-10M10 73H23M-24 79H-10M10 79H24", paper, 3);
  if (cfg.wrap)
    s +=
      path("M-21 36L27 79L26 96L-26 49Z", cfg.wrap) +
      path("M-23 40L26 84M-22 47L25 91", "none", 1.4) +
      path("M-26 98H26L32 145H-32Z", coat) +
      path(
        "M-29 131H29M-31 140H31M-23 136l5 -5 5 5 5 -5 5 5 5 -5 5 5 5 -5 5 5",
      );
  s += at(
    face(i, m, cfg),
    (cfg.gaze || 0) * 0.6,
    0,
    (child ? 1.1 : 1) * (cfg.headScale || 1),
    (bones.Head || 0) +
      (action === "Thinking" ? -9 : action === "Shrugging" ? 8 : 0),
  );
  for (let [k, [a, b, x, y]] of [
    [-1, left],
    [1, right],
  ]) {
    if (walk) {
      x = k * 43 + stride * 16;
      y = 73 - k * stride * 18;
    }
    if (action === "Talking" && k > 0) y += stride * 11;
    const side = k < 0 ? "Left" : "Right";
    const chain = { side, root: [k * 23, 44], joint: [a, b], end: [x, y] };
    [[a, b], [x, y]] = bend(
      [k * 23, 44],
      [a, b],
      [x, y],
      bones,
      side,
      "Shoulder",
      "Elbow",
    );
    s +=
      action === "Thinking" &&
      k === 1 &&
      !bones.RightShoulder &&
      !bones.RightElbow
        ? path("M19 54L28 73Q32 81 40 75Q47 69 37 56L18 26L7 33L21 55", coat)
        : limb([k * 23, 44], [a, b], [x, y], 10, 6.5, coat);
    cfg.handles?.push({ ...chain, tip: [x, y] });
    let wave =
      cfg.gesture === "Open" ||
      (["Waving", "Celebrating", "Stretching"].includes(action) && y < 20);
    s += at(
      wave
        ? path(
            "M-6 6Q-14 1 -13 -6Q-12 -10 -7 -5L-8 -16Q-6 -20 -3 -15V-20Q0 -24 2 -18L3 -14Q7 -21 8 -13Q12 -15 11 -8L7 6Z",
            skin,
          )
        : (action === "Pointing" || cfg.gesture === "Point") && k > 0
          ? path(
              "M-4 -6Q1 -12 7 -6L21 -8Q27 -5 20 -2L11 0Q13 10 2 8L-4 6Z",
              skin,
            )
          : dot(0, 0, 8, skin) + path("M-5 -4q5 -3 7 1", "none", 1.6),
      x,
      y,
      1,
      wave ? k * 14 : 0,
      k < 0,
    );
    const prop = k === 1 ? cfg.prop : cfg.leftProp;
    if (prop) {
      const held = {
        Pen: path("M-6 16L8-22L13-20L-3 17L-8 22Z", gold),
        Flag: path("M0 14V-39M1-38L34-31L1-20Z", rose),
        Phone: box(-10, -21, 20, 34, slate) + box(-7, -18, 14, 24, sky),
        Book: box(-16, -17, 32, 30, mint) + path("M-10-17V12M-5-9H10"),
        Microphone: path("M-3 10L-5-15H5L3 10Z", slate) + dot(0, -19, 8, black),
      };
      if (Object.hasOwn(held, prop))
        s += at(
          held[prop] + dot(-4, 1, 4, skin),
          x,
          y,
          1,
          prop === "Microphone" ? -28 : 0,
        );
    }
  }
  s +=
    {
      Carrying:
        box(-32, 48, 64, 38, "#f8d3a3") + path("M-8 48v18H8V48M-30 79h20"),
      Writing: box(-30, 87, 63, 17, paper) + path("M8 89L26 53M-20 96h23"),
      Waving: path("M75 4q9 7 6 18M81 -4q14 9 11 22"),
      Celebrating: path(
        "M-71 41l-10 6M-53 54l-3 11M-39 -19l-6 -8M40 -15l4 -9M72 38l10 3M60 49l4 9",
      ),
      Thinking:
        path("M39 -22q7 -14 18 -5q8 9 -8 15v4") + dot(49, 0, 1.8, black),
      Running: path("M-81 91h32M-95 106h41M-99 116h23"),
      Reading:
        path(
          "M0 61Q-16 49 -35 51L-32 87Q-16 86 0 96Q17 86 32 87L35 51Q16 49 0 61V96",
          paper,
        ) + path("M-26 62l17 5M-26 71l16 5M26 62l-17 5M25 71l-15 5", "none", 2),
      Working:
        box(-36, 58, 72, 39, sky, 5) +
        dot(0, 77, 5) +
        box(-43, 95, 86, 6, slate),
      Calling:
        at(
          box(-7, -17, 14, 34, slate) + path("M-3 -12h6", "none", 2),
          28,
          10,
          1,
          -12,
        ) + path("M43 -9q9 4 6 16M49 -16q13 5 10 22"),
      Photographing:
        box(-17, 5, 26, 14, slate) +
        box(-27, 12, 54, 31, slate) +
        dot(0, 27, 13) +
        dot(0, 27, 8, sky) +
        dot(19, 19, 2, gold),
      Shopping:
        path("M31 110Q43 74 55 110") +
        path("M24 106H62L68 151H20Z", rose) +
        path("M32 119q10 10 21 0"),
      Winning:
        path(
          "M-17 53Q-38 50 -17 70H17Q38 50 17 53M-18 48H18Q17 70 4 73V82H15V90H-15V82H-4V73Q-18 69 -18 48Z",
          gold,
        ) + path("M-5 57l5 7l6 -8"),
      Painting:
        path(
          "M-28 55Q-57 59 -47 80Q-32 95 -13 76Q-9 70 -18 70Q-25 69 -22 62Z",
          paper,
        ) +
        dot(-37, 66, 4, rose) +
        dot(-31, 78, 4, sky) +
        path("M50 51L61 9L67 11L56 51Z", gold) +
        path("M61 9Q54 4 72 -12Q68 -4 67 11Z", mint),
      Gardening:
        path("M0 71V48Q-21 51 -23 35Q0 32 0 48Q5 28 24 32Q21 53 0 52", mint) +
        path("M-17 65H17L12 91H-12Z", rose) +
        box(-20, 61, 40, 8, rose),
      Teaching: path("M68 47L112 -12", "none", 4) + dot(112, -12, 4, rose),
      Drinking:
        path("M19 35Q43 34 30 48L20 49M-8 33H21V58H-8Z", paper) +
        path("M24 27q-4 -4 0 -7M31 26q-4 -5 1 -6"),
    }[action] || "";
  return s;
}
const tree =
  path("M-6 0V-82H6V0Z", "#c49468") +
  path(
    "M-25 -55C-60 -60 -48 -99 -32 -103Q-29 -145 1 -145Q35 -143 31 -103Q60 -74 25 -55Q0 -47 -25 -55Z",
    mint,
  ) +
  path("M0 -57V-114M0 -75l-19 -17M0 -94l14 -10");
const cloud = path(
  "M0 0Q-13 -29 15 -25C29 -62 65 -49 66 -25Q99 -32 93 0Z",
  paper,
);
const plant =
  path(
    "M-2 -40Q-41 -47 -33 -85Q-8 -78 0 -47Q-9 -89 18 -108Q34 -85 4 -47Q22 -85 44 -75Q43 -44 5 -40Z",
    mint,
  ) +
  path("M-20 -40H23L16 0H-14Z", rose) +
  box(-24, -43, 50, 9, rose);
const clock =
  dot(0, 0, 22) + path("M0 -14V1L12 7M0 -20v2M18 0h2M-20 0h2M0 19v1");
const windowArt =
  box(0, 0, 143, 125, "#eaf6ff") +
  at(cloud, 18, 50, 0.61) +
  path("M0 125L40 75L66 100L113 57L143 93V125Z", mint) +
  path("M71 0V125M0 63H143") +
  box(-5, 125, 153, 7);
const shelf =
  box(0, 0, 136, 180, "#f9e4bc") +
  [0, 1, 2]
    .map((row) =>
      at(
        Array.from({ length: 8 }, (_, j) => {
          let h = 31 + ((17 * j + row * 13) % 18);
          return (
            box(
              10 + j * 14,
              54 - h,
              13,
              h,
              [mint, sky, rose, gold, paper][(j + row) % 5],
              1,
            ) + path("M" + (13 + j * 14) + " 45h7")
          );
        }).join("") + path("M0 55h136"),
        0,
        60 * row,
      ),
    )
    .join("");
const deskArt =
  box(0, 0, 180, 13, "#f5c995") +
  box(10, 13, 12, 70, slate) +
  box(158, 13, 12, 70, slate);
const sun =
  dot(0, 0, 26, gold) +
  Array.from({ length: 12 }, (_, j) =>
    at(path("M0 -34v-9"), 0, 0, 1, j * 30),
  ).join("");
const field =
  at(sun, 480, 56) +
  at(cloud, 73, 65) +
  at(cloud, 321, 84, 0.7) +
  path(
    "M16 243Q90 179 220 218Q360 156 584 222M347 221Q467 189 578 258M28 290h37M401 307h48M252 301l-8 -13m8 13l9 -12",
  );
const room = path(
  "M23 272H578M30 282H572M60 289l-22 26M488 290l39 29M336 290l13 25",
);
const fig = (i, a, x, y = 300, k = 1, flip = false) =>
  at(person(i, a), x, y - 182 * k, k, 0, flip);
const board =
  box(0, 0, 269, 145, "#f6fffb") +
  box(-6, 145, 282, 8, "#f7d7a0") +
  path(
    "M24 24H131M24 36H97M24 123H241M33 109L82 68L127 88L213 29M192 29h21v21",
  ) +
  box(54, 101, 19, 22, mint) +
  box(101, 99, 19, 24, rose) +
  box(149, 81, 19, 42, gold) +
  box(194, 66, 19, 57, sky);
const stall =
  box(0, 0, 270, 180, "#fff7e5") +
  path("M-16 31L7 -18H263L286 31Z", paper) +
  Array.from({ length: 8 }, (_, i) =>
    at(
      path("M0 0H37Q36 32 18 29Q0 30 0 0Z", i % 2 ? paper : rose),
      i * 37 - 13,
      31,
    ),
  ).join("");
const books =
  box(0, 0, 63, 12, mint) +
  box(-7, 12, 68, 12, rose) +
  box(2, 24, 64, 11, gold) +
  path("M8 6h48M5 18h46M9 30h42");
const group = [
  [
    "Classroom lesson",
    "school teacher kids learning maths students",
    room +
      at(board, 232, 33) +
      at(clock, 74, 59) +
      fig(0, "Teaching", 146, 292, 1.06) +
      fig(2, "Reading", 333, 311, 0.81) +
      fig(3, "Waving", 460, 307, 0.8) +
      at(deskArt, 281, 235, 1.21),
  ],
  [
    "Team strategy",
    "business office startup meeting presentation report",
    room +
      at(board, 151, 36) +
      at(plant, 547, 290) +
      fig(5, "Teaching", 78, 292, 0.96) +
      fig(4, "Thinking", 442, 302, 1, true) +
      fig(1, "Working", 289, 324, 0.89) +
      at(deskArt, 198, 247),
  ],
  [
    "Family story time",
    "home children parents grandma book reading",
    room +
      at(windowArt, 91, 31) +
      at(shelf, 403, 46) +
      at(plant, 54, 291, 0.8) +
      fig(6, "Reading", 287, 302, 1.12) +
      fig(2, "Thinking", 172, 309, 0.75) +
      fig(3, "Waving", 404, 318, 0.72, true) +
      at(books, 475, 285),
  ],
  [
    "Quiet library",
    "study student bookshelf school reading book",
    room +
      at(shelf, 32, 56, 1.15) +
      at(shelf, 419, 56, 1.15) +
      at(clock, 302, 43) +
      fig(4, "Reading", 290, 310, 1.04) +
      at(deskArt, 195, 229) +
      at(books, 327, 194),
  ],
  [
    "Home office",
    "remote work computer online freelancer working laptop",
    room +
      at(windowArt, 74, 45, 1.16) +
      at(clock, 463, 55) +
      at(plant, 85, 298) +
      fig(0, "Working", 317, 312, 1.13) +
      at(deskArt, 209, 217, 1.21) +
      at(books, 372, 182) +
      at(plant, 503, 308, 1.25),
  ],
  [
    "Park race",
    "running athletics jogging fitness children sports competition",
    field +
      at(tree, 54, 270, 0.87) +
      at(tree, 538, 264) +
      path("M30 313Q181 277 570 310M90 330Q220 297 561 327") +
      fig(3, "Running", 177, 304, 1.1) +
      fig(2, "Running", 373, 322, 1.19) +
      fig(1, "Celebrating", 476, 259, 0.67),
  ],
  [
    "Community garden",
    "outdoors planting nature school sustainability environment",
    field +
      at(tree, 72, 259, 1.13) +
      at(tree, 554, 268, 0.86) +
      fig(7, "Gardening", 206, 300, 1.18) +
      fig(2, "Gardening", 374, 311, 0.87) +
      [86, 290, 482, 543]
        .map((x, j) => at(plant, x, 312, 0.52 + j * 0.055))
        .join(""),
  ],
  [
    "Art studio",
    "painter creative hobby artist painting easel",
    room +
      at(windowArt, 44, 39) +
      at(plant, 84, 304) +
      path("M342 306L431 39L514 306M431 39V304", "none", 8) +
      box(337, 64, 190, 139) +
      at(sun, 475, 96, 0.55) +
      at(cloud, 367, 113, 0.64) +
      path("M338 175L391 128L433 162L459 134L525 181V202H338Z", mint) +
      box(326, 202, 213, 10, gold) +
      fig(1, "Painting", 264, 297, 1.16),
  ],
  [
    "Graduation awards",
    "prize success winner podium ceremony celebration school achievement",
    path("M39 25Q299 132 561 25") +
      Array.from({ length: 11 }, (_, j) =>
        at(
          path("M-13 0H13L0 26Z", [sky, gold, rose][j % 3]),
          60 + 48 * j,
          34 + 43 * (1 - ((j - 5) / 5) ** 2),
          1,
          3 * (5 - j),
        ),
      ).join("") +
      box(67, 272, 466, 49, sky) +
      box(221, 235, 158, 86, gold) +
      path("M288 269l13 -11v42m-15 0h30", "none", 6) +
      fig(3, "Winning", 300, 235, 0.84) +
      fig(2, "Celebrating", 148, 272, 0.82) +
      fig(0, "Waving", 457, 272, 0.84),
  ],
  [
    "Market day",
    "shopping grocery store vegetables food customer vendor retail",
    at(stall, 79, 54) +
      fig(5, "Waving", 211, 268, 0.85) +
      box(62, 203, 304, 100, "#f7d6a3") +
      Array.from(
        { length: 12 },
        (_, j) =>
          dot(77 + j * 25, 196, 12, j < 4 ? mint : j < 8 ? rose : gold) +
          path("M" + (77 + j * 25) + " 188l5 -9"),
      ).join("") +
      box(53, 207, 320, 15) +
      path("M38 305H557M90 279H338") +
      fig(6, "Shopping", 475, 302, 1.12, true),
  ],
  [
    "Mountain holiday",
    "travel tourist family adventure photography landscape trip",
    at(sun, 455, 68) +
      at(cloud, 84, 64) +
      path("M17 236L174 55L351 232Z", sky) +
      path("M123 114L175 55L228 115L193 105L176 126L158 105Z", paper) +
      path("M219 230L367 36L566 235Z", mint) +
      path("M307 115L367 36L450 119L391 93L370 120L347 99Z", paper) +
      at(tree, 540, 284) +
      at(tree, 57, 274, 0.69) +
      fig(4, "Photographing", 181, 309, 1.07) +
      fig(3, "Celebrating", 392, 311, 0.85),
  ],
  [
    "Cafe conversation",
    "friends coffee tea break meeting restaurant cafe talking",
    room +
      at(windowArt, 228, 27) +
      at(plant, 63, 290) +
      at(plant, 532, 290) +
      fig(7, "Drinking", 175, 302, 1.04) +
      fig(6, "Drinking", 432, 302, 1.03, true) +
      at(deskArt, 219, 218, 0.93) +
      at(plant, 302, 218, 0.5),
  ],
];
module.exports = function (add) {
  for (const [name, tags, body] of group)
    add(
      "scene-" + name,
      name,
      "Scenes",
      "Sketch",
      "scene " + tags,
      art(body, "0 0 600 340"),
    );
  for (const [action] of Object.entries(moves).slice(0, 22)) {
    for (const [i, [name, tags]] of cast.entries()) {
      const cat =
        Object.keys(moves).indexOf(action) < 12
          ? "Character poses"
          : "Character activities";
      add(
        "actor-" + i + action,
        name + " · " + action,
        cat,
        "Sketch",
        "character person " +
          tags +
          " " +
          moves[action][3] +
          " " +
          moods[moves[action][0]],
        art(
          person(i, action),
          action === "Teaching"
            ? "-72 -52 200 246"
            : action === "Pointing"
              ? "-70 -52 188 246"
              : "-106 -52 212 246",
        ),
      );
    }
  }
  for (let m = 0; m < moods.length; m++)
    for (let [i, [name, tags]] of cast.entries()) {
      add(
        "face-" + i + "-" + m,
        name + " · " + moods[m],
        "Expressions",
        "Sketch",
        "character face portrait emotion " + tags,
        art(face(i, m), "-48 -49 96 100"),
      );
    }
};
const actions = Object.keys(moves);
function profile(n) {
  const i = n % 8,
    j = Math.floor(n / 8);
  return {
    base: i,
    haircut: (i + j * 3) % 8,
    outfit: (i + j) % 8,
    age: i === 2 || i === 3 ? "Child" : i > 5 ? "Senior" : "Adult",
    skin: [
      "#ffdfbd",
      "#975633",
      "#be7b54",
      "#edb383",
      "#76462e",
      "#e99466",
      "#c78049",
    ][(n + j) % 7],
    shirt: [mint, rose, sky, lav, gold, "#c4e89f", "#ef99b4"][(n * 3 + j) % 7],
    hair:
      i > 5 ? "#e0dfdf" : ["#283344", "#5c3930", "#342342", "#76452a"][j % 4],
    traditional: j === 5,
    name: cast[i][0] + " " + (j + 1),
  };
}
function character(
  c,
  action = "Standing",
  stride = 1,
  open = 0,
  portrait = false,
) {
  if (c.cutout) {
    const { w, h, parts, pivots } = c.cutout;
    const encode = (v) =>
      String(v)
        .replaceAll("&", "&amp;")
        .replaceAll('"', "&quot;")
        .replaceAll("<", "&lt;");
    const transform = (k) => {
      const [x, y] = pivots[k] || [w / 2, h / 2];
      return (
        "rotate(" +
        (Number(c.bones?.[k]) || 0) +
        " " +
        Number(x) +
        " " +
        Number(y) +
        ")"
      );
    };
    const limbs = new Map();
    for (const [key, chain] of Object.entries(c.cutout.chains || {})) {
      const {side, parent, child, leg, end} = chain;
      const root = pivots[key], joint = pivots[side + child];
      const [mid, tip] = bend(root, joint, end, c.bones || {}, side, parent, child);
      c.handles?.push({root, joint, end, side, leg, tip});
      limbs.set(key, "M" + root.map(Number).join(" ") + "L" + mid.join(" ") + "L" + tip.join(" "));
    }
    return art(
      parts
        .map((q) => {
          const base = q.joint
            .replace("Elbow", "Shoulder")
            .replace("Knee", "Hip");
          const t = limbs.has(q.chain) ? "" :
            (base === q.joint ? "" : transform(base) + " ") +
            transform(q.joint);
          return (
            '<path transform="' +
            t +
            '" d="' +
            encode(limbs.get(q.chain) || q.d) +
            '" stroke="' +
            encode(q.stroke) +
            '" fill="' +
            encode(q.fill) +
            '" stroke-width="' +
            Number(q.width) +
            '" opacity="' +
            Number(q.opacity) +
            '" fill-rule="' +
            (q.rule === "evenodd" ? "evenodd" : "nonzero") +
            '"/>'
          );
        })
        .join(""),
      "0 0 " + Number(w) + " " + Number(h),
    );
  }
  const i = c.base,
    cfg = {
      ...c,
      stride,
      open,
      palette: ["", "", c.shirt, c.skin, c.hair],
      wrap: c.traditional ? "#e97968" : null,
    };
  if (portrait) return art(face(i, c.mood, cfg), "-52 -53 104 110");
  const body = person(i, action, cfg);
  return art(body, "-110 -55 230 252");
}
function blend(a, b) {
  const times = new Set([
    0,
    1,
    ...(a.poses || []).map((k) => k.at),
    ...b.poses.map((k) => k.at),
  ]);
  return [...times]
    .sort((x, y) => x - y)
    .map((at) => {
      const left = pose(a, at),
        right = pose(b, at);
      const joints = new Set([...Object.keys(left), ...Object.keys(right)]);
      return {
        at,
        bones: Object.fromEntries(
          [...joints].map((k) => [k, ((left[k] || 0) + (right[k] || 0)) / 2]),
        ),
      };
    });
}
module.exports.rig = {
  blend,
  solve,
  pose,
  bend,
  character,
  actions,
  moods,
  profile,
  cast,
};
module.exports.modules = {
  art,
  at,
  path,
  dot,
  box,
  field,
  room,
  tree,
  plant,
  clock,
  windowArt,
  shelf,
  board,
  books,
  deskArt,
  stall,
};
