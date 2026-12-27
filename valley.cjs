// Original landscape and workshop drawings. Shared props keep the sets consistent.
const {
  modules: {
    art,
    at,
    path: p,
    dot: d,
    box: b,
    plant,
    room,
    windowArt,
    tree,
    books,
  },
  rig,
} = require("./sketchbook.cjs");
const blue = "#b4ddf3",
  leaf = "#78ccab",
  gold = "#ffd276",
  navy = "#354762",
  red = "#ef907e",
  ivory = "#fff6dd",
  white = "#ffffff";
const hills =
  d(470, 61, 35, gold) +
  p("M10 160Q88 16 170 99L235 130Q339 3 410 87L582 168V241H10Z", leaf) +
  p("M10 210Q138 94 267 160T582 144V264H10Z", "#bce398");
const water =
  p("M10 173Q180 145 370 176Q450 193 582 166V320H10Z", blue) +
  p("M31 190h57m46 104h160m-99-11h55m90-86h38m81 90h90m-464-15h46m303-16h55");
const hut =
  b(6, 37, 106, 60, gold) +
  p("M-5 37L53 0L124 37Z", red) +
  b(20, 50, 26, 47, navy) +
  b(64, 50, 32, 24, ivory) +
  p("M80 51v21M7 98L4 119M110 98l2 23M57 98v23");
const reeds = p(
  "M0 0Q-3-22-26-45Q2-36 5-10Q2-52 14-67L12-10Q20-34 37-39L22 0Z",
  leaf,
);
const loom =
  b(10, 0, 184, 158, ivory) +
  b(22, 6, 160, 148, red) +
  p(
    "M22 27H182M22 37H182M22 124H182M22 134H182M13 159V202M192 159V202M22 81L62 49L102 81L142 49L182 81L142 114L102 81L62 114Z",
    gold,
  ) +
  p("M33 82L62 61L91 82L62 102ZM113 82L142 61L171 82L142 102Z", navy);
const counter =
  b(0, 0, 394, 64, gold) + p("M14 64V96M376 64V96M13 14H381M13 49H381");
const tent =
  p("M10 62L60 7H487L545 62Z", ivory) +
  [0, 1, 2, 3, 4, 5, 6, 7]
    .map((i) =>
      at(p("M0 62V76Q33 111 66 76V62Z", i % 2 ? red : ivory), 10 + i * 66),
    )
    .join("") +
  p("M24 92V282M530 92V282", "none", 8);
const gems = (x, y, color) =>
  at(
    [0, 1, 2, 3, 4]
      .map((i) => d(i * 17, i % 2 ? -20 : -11, 12, color))
      .join("") + p("M-20-8H86L69 18H-4Z", ivory),
    x,
    y,
  );
function fig(i, action, x, y, s = 1) {
  const body = rig
    .character({ ...rig.profile(i), mood: 0 }, action)
    .replace(/^<svg[^>]*>|<\/svg>$/g, "");
  return at(body, x, y, s);
}
const deer =
  p(
    "M78 72C45 79 31 106 47 140L39 192H55L71 139L126 137L144 191H159L153 128Q177 95 183 64L215 58L224 41L174 31L151 46L135 87Z",
    "#ce925c",
  ) +
  p("M43 98Q28 70 19 81Q21 95 43 107M156 51L134 25Q158 24 170 42", ivory) +
  p(
    "M169 37Q135 1 150-52Q161-16 188-12M152-13Q109-22 114-52M178 32Q159-12 202-55M181-23Q213 0 223-24",
    "none",
    5,
  ) +
  d(190, 43, 3, navy) +
  p("M219 46l-4 4M54 130Q83 100 138 125M84 89l5 3m9 1l6 3m9 2l4 2");
const printer =
  b(0, 30, 260, 119, blue) +
  b(32, 5, 196, 64, white) +
  b(29, 82, 210, 33, navy) +
  p("M44 100H222L246 183H20Z", white) +
  p("M42 150L79 124L110 147L147 116L214 163H47Z", leaf) +
  d(177, 123, 10, gold) +
  d(243, 47, 6, red);
const scenes = [
  [
    "Morning on Loktak",
    "lake phumdi floating homes boat",
    hills +
      water +
      at(hut, 324, 81, 0.92) +
      p("M266 196Q280 167 351 185Q442 157 507 199Q442 226 317 211Z", leaf) +
      fig(45, "Sitting", 165, 159, 0.52) +
      p("M54 218Q156 246 273 218L237 260H87Z", gold) +
      p("M176 177L122 280", "none", 5) +
      at(reeds, 54, 321) +
      at(reeds, 532, 310),
  ],
  [
    "Sangai at Keibul Lamjao",
    "brow antlered deer grassland",
    hills +
      water +
      p("M15 288Q245 213 580 252V326H14Z", leaf) +
      at(deer, 146, 103) +
      at(reeds, 119, 289) +
      at(reeds, 378, 276) +
      at(reeds, 451, 270, 1.42),
  ],
  [
    "A stall at Ima Keithel",
    "imphal women market fruit",
    at(tent, 21, 16) +
      fig(40, "Greeting", 219, 132, 0.7) +
      fig(46, "Talking", 371, 132, 0.71) +
      at(counter, 100, 218) +
      gems(144, 204, red) +
      gems(261, 205, leaf) +
      gems(386, 206, gold),
  ],
  [
    "Phanek border design",
    "textile weaving loom",
    room +
      at(loom, 79, 74, 1.15) +
      fig(40, "Pointing", 373, 105, 1.16) +
      at(plant, 520, 287),
  ],
  [
    "Bamboo houses in the hills",
    "village mountains landscape",
    hills +
      at(hut, 61, 122, 1.2) +
      at(hut, 362, 89, 0.9) +
      at(tree, 306, 215, 0.74) +
      p("M110 264Q278 246 389 203Q446 252 196 320Z", ivory) +
      fig(42, "Walking", 318, 206, 0.62),
  ],
  [
    "At the print shop",
    "printer press proof colour",
    room +
      at(printer, 244, 72, 1.15) +
      fig(4, "Presenting", 119, 102, 1.16) +
      [0, 1, 2, 3]
        .map((i) => d(299 + i * 42, 311, 16, [blue, red, gold, navy][i]))
        .join(""),
  ],
  [
    "Reading by the window",
    "library school",
    room +
      at(windowArt, 249, 38) +
      at(plant, 517, 292) +
      fig(2, "Reading", 149, 120, 1.02) +
      fig(7, "Sitting", 363, 138, 0.91) +
      at(books, 262, 283),
  ],
  [
    "Workshop demonstration",
    "training craft",
    room +
      at(loom, 324, 60) +
      fig(46, "Teaching", 159, 100, 1.1) +
      fig(43, "Listening", 254, 182, 0.72),
  ],
  [
    "Canoe practice",
    "sport lake boat",
    hills +
      water +
      fig(1, "Sitting", 235, 130, 0.68) +
      fig(0, "Sitting", 351, 130, 0.68) +
      p("M84 220Q247 262 502 221L450 268H142Z", red) +
      p("M216 161L151 294M329 161L265 294", "none", 7) +
      at(reeds, 526, 309),
  ],
  [
    "Market delivery",
    "shop parcel boxes",
    at(tent, 22, 17) +
      b(78, 195, 119, 101, gold) +
      b(100, 128, 80, 67, ivory) +
      p("M137 129V194M130 196V295") +
      fig(5, "Carrying", 306, 125, 0.93) +
      fig(44, "Waving", 456, 125, 0.93),
  ],
  [
    "Solar roof inspection",
    "energy solar home power",
    hills +
      at(hut, 40, 90, 1.7) +
      p("M51 150L136 96H196L114 150Z", navy) +
      p("M75 137L140 137M101 120H159M82 150L162 97", "none", 1.4) +
      fig(5, "Pointing", 370, 135, 0.98) +
      at(reeds, 540, 310),
  ],
  [
    "Tree nursery",
    "gardening seedlings planting",
    hills +
      fig(42, "Gardening", 151, 103, 1.15) +
      [0, 1, 2, 3]
        .map((i) =>
          at(
            p("M0 0H68L56 64H13Z", red) +
              p("M33 0V-54Q5-88 4-61Q8-41 33-44Q67-83 68-57Q63-35 33-29", leaf),
            236 + i * 86,
            235 - (i % 2) * 26,
          ),
        )
        .join(""),
  ],
  [
    "First aid desk",
    "clinic health doctor hospital",
    b(35, 28, 530, 272, ivory) +
      b(54, 52, 115, 95, white) +
      p("M95 63H126V83H146V113H126V135H95V113H74V83H95Z", red) +
      fig(6, "Talking", 246, 111) +
      fig(3, "Listening", 470, 141, 0.86) +
      at(counter, 45, 215, 0.82) +
      b(96, 178, 62, 38, blue) +
      p("M109 179V164H143V179"),
  ],
  [
    "Bookbinding bench",
    "printing paper books binding",
    fig(0, "Working", 285, 103) +
      at(counter, 53, 218, 1.18) +
      p("M217 216L199 153Q245 136 285 165Q329 135 376 151L349 216Z", ivory) +
      p(
        "M285 165V214M215 165L264 173M220 180L267 188M303 174L353 163M304 188L350 179",
      ) +
      [red, blue, leaf, gold]
        .map((c, i) => b(78 + (i % 2) * 9, 200 - i * 16, 97, 15, c))
        .join(""),
  ],
  [
    "Weather observation",
    "rain gauge science cloud",
    hills +
      fig(2, "Pointing", 166, 127) +
      p("M324 97V285H421V97", white) +
      b(325, 203, 95, 81, blue) +
      p(
        "M325 143H352M325 168H343M325 193H352M325 218H343M325 243H352M325 268H343",
      ) +
      p(
        "M270 87C208 69 246 18 292 44Q344-14 389 43C448 9 484 81 423 87Z",
        white,
      ) +
      p("M283 104L277 119M380 116L372 133M456 122L445 143"),
  ],
  [
    "Community radio",
    "podcast studio interview audio",
    b(48, 26, 502, 251, blue) +
      fig(4, "Talking", 164, 120) +
      fig(6, "Listening", 432, 118) +
      at(counter, 76, 225, 1.14) +
      [225, 359]
        .map((x) =>
          at(
            b(-17, -52, 34, 56, navy, 15) +
              p("M-25-19Q-25 17 0 14Q25 14 25-19M0 14V40M-18 40H18", "none", 5),
            x,
            184,
          ),
        )
        .join("") +
      p(
        "M234 78H255L262 62L273 102L280 39L291 110L303 49L315 90L324 78H349",
        "none",
        5,
      ),
  ],
  [
    "Rice harvest",
    "manipur farm agriculture field",
    hills +
      fig(40, "Standing", 262, 113) +
      [0, 1, 2, 3, 4, 5, 6, 7, 8]
        .map((i) =>
          at(
            p(
              "M0 0Q13-97-22-122M3-45Q45-133 76-108M4-22Q-34-82-49-72",
              gold,
              5,
            ) +
              p(
                "M61-108L51-86L46-101M34-95L33-76L22-86M-16-112L-36-116L-19-101",
                gold,
              ),
            64 + i * 58,
            309,
            i % 2 ? 0.62 : 0.82,
          ),
        )
        .join(""),
  ],
  [
    "Handloom exhibition",
    "manipur weaving textile craft",
    at(loom, 48, 60, 1.23) +
      fig(41, "Presenting", 372, 118, 1.07) +
      at(loom, 478, 162, 0.53),
  ],
  [
    "Cycling lesson",
    "sport road safety school",
    hills +
      fig(7, "Teaching", 143, 107) +
      d(299, 236, 64, white) +
      d(504, 236, 64, white) +
      p(
        "M299 236L377 236L470 163H343ZM377 236L332 146M309 146H350M504 236L455 125H488",
        "none",
        7,
      ) +
      d(378, 235, 13, red) +
      p("M378 235L398 259H416", "none", 5),
  ],
  [
    "Packing an order",
    "shipping delivery warehouse",
    fig(5, "Working", 329, 105) +
      at(counter, 49, 225, 1.17) +
      b(229, 132, 175, 92, gold) +
      p("M229 132L201 95H376L404 132ZM229 132L201 171H377L404 132Z", ivory) +
      b(87, 164, 112, 61, red) +
      p("M143 164V225M105 208H126M105 200H126") +
      b(437, 138, 54, 87, blue) +
      p("M449 153L470 153M449 165H470M449 177H462"),
  ],
];
module.exports = (add) => {
  scenes.forEach(([name, tags, body], i) =>
    add(
      "valley-" + i,
      name,
      "Scenes",
      "Sketch",
      "manipur northeast india valley " + tags,
      art(body, "0 0 600 340"),
    ),
  );
  const roles = [
    ["Reporter", "Talking", "Microphone"],
    ["Student", "Standing", "Book"],
    ["Guide", "Walking", "Flag"],
    ["Illustrator", "Sitting", "Pen"],
    ["Caller", "Waiting", "Phone"],
    ["Singer", "Dancing", "Microphone"],
    ["Writer", "Talking", "Pen"],
    ["Presenter", "Presenting", "Phone"],
  ];
  for (let i = 0; i < 8; i++)
    for (const [j, [title, action, prop]] of roles.entries())
      for (const m of [0, 1, 3, 4, 6]) {
        const cfg = {
          ...rig.profile(i),
          mood: m,
          prop,
          bones: { RightShoulder: -22, RightElbow: -16 },
        };
        add(
          "ensemble-" + [i, j, m].join("-"),
          [rig.cast[i][0], title, rig.moods[m]].join(" "),
          "Cast studies",
          "Sketch",
          "ensemble " + action + " " + prop,
          rig.character(cfg, action),
        );
      }
};
