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
  [
    "Colour proof station",
    "printing press colour cmyk swatches",
    b(78, 34, 312, 170, navy) +
      b(90, 44, 288, 148, white) +
      [blue, red, gold, navy]
        .map(
          (c, i) =>
            b(102 + i * 68, 65, 54, 74, c) +
            p("M" + (105 + i * 68) + " 152h46m-46 11h32"),
        )
        .join("") +
      p("M209 205V229H177H302H257V205", navy) +
      at(fig(40, "Pointing", 0, 0), 486, 114, 1, 0, true) +
      at(counter, 35, 230, 1.05),
  ],
  [
    "Registration marks",
    "offset printing proof inspection loupe",
    at(
      p("M0 0H248V239H0Z", ivory) +
        p(
          "M-15 19H11M19-15V11M227-15V10M239 19H264M-14 221H8M19 229V254M229 229V255M240 221H265",
        ) +
        b(22, 23, 202, 87, blue) +
        p("M25 108L90 46L131 86L171 61L224 108Z", leaf) +
        d(191, 42, 12, gold) +
        [0, 1, 2, 3, 4, 5]
          .map((i) => p("M23 " + (130 + i * 14) + "h189"))
          .join(""),
      89,
      48,
      1,
      -5,
    ) +
      p("M402 182L510 277Q539 308 558 274L434 153Z", navy) +
      d(372, 124, 84, white) +
      d(372, 124, 71, blue) +
      d(372, 124, 38, white) +
      p("M372 62V187M313 124H433", "none", 5) +
      p("M331 85Q350 61 380 67", "none", 6),
  ],
  [
    "Paper recycling",
    "recycle waste paper sorted bins",
    fig(45, "Carrying", 174, 126) +
      [leaf, blue, gold]
        .map((c, i) =>
          at(
            p("M0 0H100L88 111H12Z", c) +
              b(-4, -10, 108, 17, navy) +
              p("M25-12L37-44L76-26L70-11", ivory) +
              p(
                "M33 50L52 18L71 50M73 40L71 53L58 50M70 67H31L40 80M31 67L40 57",
                "none",
                4,
              ),
            224 + i * 119,
            176,
          ),
        )
        .join("") +
      p("M38 300H567"),
  ],
  [
    "Kitchen garden compost",
    "compost food waste soil agriculture",
    hills +
      at(reeds, 63, 311) +
      fig(6, "Gardening", 425, 118) +
      p("M102 182Q200 55 324 182Z", "#ba8d64") +
      [0, 1, 2, 3]
        .map((i) => b(87, 181 + 31 * i, 255, 29, i % 2 ? gold : ivory))
        .join("") +
      p(
        "M186 136Q115 69 175 89L202 114Q202 46 264 68Q259 108 210 124L214 154Z",
        leaf,
      ) +
      p("M104 171V321M321 171V321", "none", 9),
  ],
  [
    "Library bookmobile",
    "van bus rural mobile library books",
    hills +
      b(44, 84, 330, 182, ivory) +
      p("M374 120H448L498 190V266H374Z", red) +
      p("M393 137H438L473 187H393Z", blue) +
      b(66, 107, 279, 115, navy) +
      [0, 1, 2, 3, 4, 5, 6, 7, 8]
        .map((i) =>
          b(
            73 + i * 29,
            128 + (i % 3) * 8,
            26,
            89 - (i % 3) * 8,
            [blue, gold, red, leaf][i % 4],
          ),
        )
        .join("") +
      [137, 414]
        .map((x) => d(x, 265, 39, navy) + d(x, 265, 18, white))
        .join("") +
      fig(2, "Reading", 524, 156, 0.8),
  ],
  [
    "Dawn fishing nets",
    "lake canoe fisherman fishing manipur",
    hills +
      water +
      fig(44, "Standing", 165, 93, 0.74) +
      p("M67 217Q178 245 321 205L277 253H109Z", red) +
      p("M184 125Q339 45 448 125L516 278Q394 319 268 266Z", "none") +
      [0, 1, 2, 3, 4]
        .map((i) =>
          p(
            "M" +
              (210 + 56 * i) +
              " " +
              (107 - Math.sin(i * 0.785) * 20) +
              "l70 163",
          ),
        )
        .join("") +
      p("M220 191Q349 221 476 179M242 228Q370 262 497 225") +
      at(reeds, 53, 308),
  ],
  [
    "Bamboo basket craft",
    "artisan weaving handmade basket",
    fig(41, "Working", 293, 70) +
      at(counter, 66, 229, 1.16) +
      [0, 1, 2]
        .map((i) =>
          at(
            p("M0 0Q62-119 124 0", "none", 6) +
              p("M0 0H124L104 77H20Z", gold) +
              p(
                "M10 23H114M15 45H109M22 64H102M31 1L39 77M59 0V77M88 0L82 77",
              ) +
              b(-3, -5, 130, 11, red),
            97 + 147 * i,
            155,
            0.92,
          ),
        )
        .join(""),
  ],
  [
    "Pena recital",
    "manipur music instrument performance culture",
    fig(43, "Sitting", 182, 108, 1.1) +
      at(
        p("M0 0L-7-175H7L5 0Z", gold) +
          p("M-16-158H23M-13-143H20M0-175V14") +
          d(0, 11, 35, "#b37447") +
          d(0, 11, 25, ivory) +
          p("M-66-57Q12-119 88-57L-66-35", "none", 4),
        238,
        225,
        0.97,
        15,
      ) +
      fig(3, "Listening", 447, 146, 0.83) +
      p("M48 301H547M64 313H500"),
  ],
  [
    "Satellite uplink",
    "internet wireless network village connectivity",
    hills +
      at(hut, 315, 139, 1.25) +
      p("M136 180L82 302H234L181 180Z", navy) +
      p("M52 146Q136 273 248 64Z", ivory) +
      p("M150 113L100 57L180 155") +
      d(99, 56, 11, gold) +
      p("M119 44Q154 39 162 70M130 25Q175 22 184 61", "none", 5) +
      at(reeds, 513, 305),
  ],
  [
    "Rainwater collection",
    "rain barrel tank roof water harvesting",
    hills +
      at(hut, 38, 91, 1.54) +
      p("M210 150H319V199H397", "none", 10) +
      b(340, 177, 173, 135, blue, 19) +
      b(332, 172, 189, 20, navy) +
      p("M342 216H512M342 265H512M513 279H548V298M521 271H545", "none", 4) +
      [0, 1, 2, 3, 4, 5, 6]
        .map((i) => p("M" + (77 + 38 * i) + " 38l-16 41m22-17l-13 29"))
        .join(""),
  ],
  [
    "Mountain wind farm",
    "renewable wind turbines power clean electricity",
    hills +
      [
        [102, 137, 0.8],
        [259, 95, 1.45],
        [445, 141, 0.95],
      ]
        .map(([x, y, s]) =>
          at(
            p("M-3 0L-9 137H9L3 0Z", white) +
              [0, 120, 240]
                .map((a) => at(p("M0 0Q-14-20 0-60L6-6Z", ivory), 0, 0, 1, a))
                .join("") +
              d(0, 0, 6, navy),
            x,
            y,
            s,
          ),
        )
        .join("") +
      p("M10 292Q175 241 313 288T582 267V322H10Z", leaf) +
      at(reeds, 67, 316, 0.65),
  ],
  [
    "Power for the village",
    "home battery storage energy electricity",
    hills +
      at(hut, 43, 103, 1.6) +
      p("M106 245V291H461V234", "none", 6) +
      b(370, 139, 142, 132, navy, 14) +
      b(413, 123, 56, 16, gold) +
      b(382, 151, 118, 108, leaf, 7) +
      p("M452 160L408 211H434L425 251L475 194H446Z", gold) +
      p(
        "M348 111L329 91M391 98L384 70M490 97L504 69M533 124L558 100",
        "none",
        5,
      ),
  ],
  [
    "Anatomy of a flower",
    "botany plant flower petals roots science",
    d(138, 80, 38, gold) +
      p("M20 251Q244 230 580 251V317H20Z", "#dfb28b") +
      p(
        "M306 248Q307 277 261 300M299 269L315 303M282 288L254 282M306 249L352 292M337 278L347 263",
        ivory,
        4,
      ) +
      p("M307 244Q288 170 315 97", "none", 8) +
      p(
        "M300 215Q216 216 195 147Q269 145 300 215M306 190Q311 137 410 145Q389 207 306 190",
        leaf,
      ) +
      p("M208 158L298 212M310 187L392 153") +
      Array.from({ length: 8 }, (_, i) =>
        at(p("M0 0C-60-66 56-79 0 0", red), 315, 83, 1, i * 45),
      ).join("") +
      d(315, 83, 24, gold) +
      p("M354 59H488M369 179H530M258 286H91") +
      [
        [488, 59],
        [530, 179],
        [91, 286],
      ]
        .map(([x, y]) => d(x, y, 6, navy))
        .join(""),
  ],
  [
    "Pollinators at work",
    "honey bee flower pollen pollination garden",
    p("M32 256Q128 159 190 226T352 189", "none", 2) +
      at(
        p("M0 0C-123-99 9-111 12-12C57-112 115-10 0 0", blue) +
          p("M-79 9Q-24-50 32-5Q58 50-35 40Z", gold) +
          p("M-42-12Q-49 16-32 39M-14-21Q-24 15-3 38", "none", 10) +
          d(38, 8, 28, gold) +
          d(47, 2, 4, navy) +
          p("M47 18q7 4 12-4M36-19Q27-39 14-32M46-18Q56-43 69-32"),
        230,
        125,
        1.4,
        12,
      ) +
      p("M456 320Q458 240 446 190", "none", 7) +
      p("M451 281Q472 229 549 254Q530 311 451 281", leaf) +
      [0, 60, 120, 180, 240, 300]
        .map((a) => at(p("M0 0C-59-88 58-87 0 0", red), 449, 163, 1.2, a))
        .join("") +
      d(449, 163, 28, gold),
  ],
  [
    "A clear night",
    "stars astronomy telescope moon observation",
    b(11, 12, 578, 309, navy, 18) +
      p("M486 36A53 53 0 1 0 551 99Q481 111 486 36", ivory) +
      [
        [71, 131],
        [329, 56],
        [173, 58],
        [376, 134],
        [528, 226],
        [58, 55],
        [421, 197],
      ]
        .map(([x, y]) =>
          at(p("M0-12L4-3L13 0L4 4L0 12L-4 4L-12 0L-4-4Z", gold), x, y),
        )
        .join("") +
      p(
        "M174 301L230 169L295 301H281L231 197L188 301ZM226 177V301H237V177",
        white,
      ) +
      at(
        b(-124, -10, 58, 20, leaf) +
          b(-72, -22, 176, 44, white) +
          b(82, -30, 25, 60, blue) +
          b(-133, -17, 12, 34, red),
        229,
        151,
        1.13,
        -29,
      ) +
      d(230, 173, 14, gold),
  ],
  [
    "Orbits around the sun",
    "solar system planets earth orbit space",
    d(289, 170, 44, gold) +
      [95, 170, 261]
        .map((r, i) =>
          at(
            p(
              "M-" +
                r +
                " 0a" +
                r +
                " " +
                r * 0.46 +
                " 0 1 0 " +
                2 * r +
                " 0a" +
                r +
                " " +
                r * 0.46 +
                " 0 1 0 -" +
                2 * r +
                " 0",
            ) + d(i === 1 ? -r : r, 0, 12 + 7 * i, [blue, red, leaf][i]),
            289,
            170,
            1,
            -12,
          ),
        )
        .join("") +
      p(
        "M243 128L227 110M340 130L360 112M333 213L348 229M245 211L229 229",
        "none",
        5,
      ),
  ],
];
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const wall = b(12, 12, 576, 307, "#fffaf1", 17) + p("M13 260H587M13 266H587");
const chart =
  b(42, 35, 245, 166, white, 9) +
  p("M62 174V62M62 174H267") +
  [47, 75, 55, 110]
    .map((v, i) => b(79 + i * 45, 174 - v, 31, v, [leaf, blue, red, gold][i]))
    .join("");
const drop =
  p("M0-43C-6-23-32 0-25 20C-16 45 18 45 26 20C33-2 7-23 0-43Z", blue) +
  p("M-14 8Q-19 23-5 26", "none", 4);
const handle =
  p("M-14 0Q-18-20-8-37Q12-57 20-34L18 9Q6 25-14 0Z", red) +
  p("M-4-20L6-26L8-12");
const desk =
  b(48, 239, 505, 60, "#edb871") +
  b(21, 229, 558, 22, gold, 4) +
  b(40, 251, 17, 68, navy) +
  b(541, 251, 17, 68, navy);
const bottle =
  b(-14, -55, 28, 17, navy) +
  p("M-14-39Q-31-30-29-11V46Q0 59 29 46V-11Q31-30 14-39Z", white) +
  b(-29, -12, 58, 40, leaf, 0) +
  at(drop, 0, 8, 0.36);
const coin =
  d(0, 0, 35, gold) +
  d(0, 0, 28, "none") +
  p("M-10-16H12M-10-7H12M-7-16Q13-6-9 0L7 17", "none", 4);
const parcel =
  b(0, 0, 100, 78, "#edb871") +
  b(39, 0, 22, 32, ivory, 0) +
  p("M10 58h32M10 66h17");
const tube =
  p("M-16-59H16V18Q15 40 0 40Q-15 40-16 18Z", white) +
  p("M-16-12Q0-18 16-11V18Q15 40 0 40Q-15 40-16 18Z", leaf) +
  p("M-16-42H-5M-16-34H-8M-16-26H-5") +
  b(-21, -64, 42, 8, blue);
const stack = repeat(
  5,
  (i) =>
    b(-30, -i * 12, 60, 12, gold, 5) +
    p("M-21 " + (-i * 12 + 2) + "v7m6-7v7m6-7v7"),
);
const mail =
  b(-69, -44, 138, 88, ivory, 6) +
  p("M-68-42L0 10L68-42M-68 43L-18-4M68 43L18-4") +
  d(0, 9, 12, red);
const plate = d(0, 0, 105, white) + d(0, 0, 87, ivory) + p("M0-86V86M0 0H87");
const fruit =
  p(
    "M0-23Q20-39 29-18Q39 9 15 31Q4 35 0 29Q-15 39-27 17Q-45-22-22-27Q-13-32 0-23Z",
    red,
  ) + p("M1-22Q-1-35 5-45M5-36Q16-51 27-39Q17-29 5-36", leaf);
scenes.push(
  [
    "Checking a water sample",
    "science lab testing drinking water microscope",
    wall +
      fig(1, "Presenting", 120, 78, 1.05) +
      b(186, 32, 116, 90, white) +
      at(drop, 244, 77, 0.85) +
      desk +
      repeat(4, (i) => at(tube, 300 + 52 * i, 180, 0.92)) +
      b(263, 178, 230, 13, navy) +
      b(252, 216, 251, 13, navy) +
      p("M268 191v25M486 191v25", "none", 6),
  ],
  [
    "Safe drinking water",
    "refill bottle filtered tap hydration",
    wall +
      b(58, 42, 215, 54, blue, 10) +
      p("M164 96V120H229V147H207V138H142V96", navy) +
      at(drop, 218, 171, 0.37) +
      b(157, 197, 117, 63, white, 6) +
      p("M157 218Q197 201 274 219V258H157Z", blue) +
      at(bottle, 386, 170, 1.68) +
      d(496, 81, 40, leaf) +
      p("M475 80l16 16l28-30", "none", 8),
  ],
  [
    "Build a balanced lunch",
    "nutrition healthy food fruits vegetables meal",
    wall +
      at(plate, 191, 148, 1.18) +
      at(fruit, 134, 150, 1.1) +
      repeat(3, (i) => d(225 + i * 16, 106 + i * 9, 12, leaf)) +
      at(
        p("M-26 0Q-4-35 28 0Q0 30-26 0Z", blue) + d(12, -3, 2, navy),
        236,
        189,
      ) +
      at(bottle, 415, 152, 1.65) +
      p("M515 63v185M501 63v39q14 14 28 0V63", "none", 5),
  ],
  [
    "Saving for school",
    "finance budget coin savings jar",
    wall +
      at(coin, 173, 57, 0.9) +
      b(80, 111, 196, 166, blue, 36) +
      repeat(4, (i) => at(coin, 134 + i * 29, 237 - (i % 2) * 48, 0.85)) +
      b(94, 99, 170, 21, navy) +
      at(stack, 375, 244, 1.3) +
      at(stack, 455, 229, 1.55) +
      at(coin, 465, 92, 1.12),
  ],
  [
    "Reading a sales chart",
    "business report accounts growth presenter",
    wall +
      chart +
      fig(0, "Presenting", 426, 87, 1.05) +
      p("M106 232h120", "none", 4) +
      d(82, 232, 9, leaf),
  ],
  [
    "Parcel dispatch",
    "post office mail delivery order envelope",
    wall +
      at(mail, 163, 107, 1.26) +
      fig(5, "Talking", 406, 72, 1.06) +
      desk +
      at(parcel, 266, 151) +
      at(parcel, 111, 128, 1.28) +
      at(stack, 500, 219, 0.72),
  ],
  [
    "Protect a message",
    "cyber safety privacy private email lock",
    b(12, 13, 576, 306, "#ebf5fa", 22) +
      at(mail, 216, 167, 2.05) +
      p("M305 139L349 139M365 139H387M360 220H385", "none", 4) +
      p(
        "M418 147V103C418 16 538 16 538 103V147H513V103C513 54 443 54 443 103V147Z",
        blue,
      ) +
      b(395, 139, 166, 135, gold, 20) +
      d(478, 192, 20, navy) +
      b(470, 202, 16, 39, navy),
  ],
  [
    "Community health visit",
    "clinic patient nurse checkup medical consultation",
    wall +
      b(211, 28, 173, 100, white) +
      p("M228 81h36l13-31l24 60l20-42l11 13h34", "none", 5) +
      fig(0, "Talking", 146, 77, 1.12) +
      fig(6, "Sitting", 432, 92, 1.06) +
      b(220, 198, 153, 98, ivory, 8) +
      p("M282 214h27v20h20v27h-20v21h-27v-21h-20v-27h20Z", red),
  ],
);
// Field science series. Keep earlier scene identifiers stable.
const sunshine =
  d(0, 0, 26, gold) +
  repeat(12, (i) => at(p("M0-36V-47", "none", 4), 0, 0, 1, 30 * i));
const breeze = p(
  "M0 10H92C118 10 107-20 88-7M15 25H134Q161 26 148 44M37 40H94",
);
const turbine =
  p("M-5 0L-10 157H10L5 0Z", white) +
  repeat(3, (i) =>
    at(p("M0 0Q-17-22 0-82Q5-90 6-76L8-23Z", ivory), 0, 0, 1, 120 * i),
  ) +
  d(0, 0, 10, red);
const panel =
  p("M-72-40H94L67 42H-98Z", navy) +
  repeat(5, (i) =>
    p("M" + (-45 + i * 28) + "-40l-26 82", "none", 1.7),
  ).replaceAll("stroke-width=", 'stroke="#d5f6ff" stroke-width=') +
  '<path d="M-80-13H85M-89 14H76" stroke="#d5f6ff"/>';
const bulb =
  p("M-24 39C-24 12-58 3-51-35C-38-95 42-90 51-34C59 4 24 12 24 39Z", gold) +
  p("M-9 40L-20-18L-7-10L1-24L11-11L20-18L9 40") +
  b(-25, 38, 50, 32, navy, 7) +
  p("M-23 47H23M-23 58H23").replace(
    "stroke-width",
    'stroke="white" stroke-width',
  ) +
  repeat(7, (i) => at(p("M0-88V-105", "none", 5), 0, -2, 1, -105 + 35 * i));
const battery =
  b(-12, -56, 24, 16, navy) +
  b(-35, -44, 70, 100, leaf, 11) +
  b(-35, -44, 70, 39, red, 7) +
  p("M-10-25H10M0-35V-15M-10 32H10");
scenes.push(
  [
    "Wind farm above the valley",
    "renewable energy air wind turbine generation",
    p("M18 233Q110 90 225 189T423 162Q527 91 582 183V301H18Z", blue) +
      p("M18 234Q120 166 301 227T582 207V307H18Z", leaf) +
      p("M18 296Q187 213 330 268T582 262V314H18Z", ivory) +
      at(turbine, 405, 155, 0.62) +
      at(turbine, 510, 188, 0.7) +
      at(turbine, 205, 121, 1.08) +
      at(breeze, 36, 73, 0.62) +
      at(breeze, 313, 62, 0.8) +
      p("M50 261l-8-14m8 14l4-20m7 20l7-11M309 289l-7-11m14 11l5-16"),
  ],
  [
    "Capture sunlight",
    "solar panels electricity power photovoltaic renewable",
    at(sunshine, 123, 79, 1.2) +
      repeat(3, (i) =>
        at(
          p("M0 0l73 77m-20-4l20 4l-4-21", "none", 4),
          134 + i * 47,
          108 - i * 23,
          0.37,
        ),
      ) +
      p("M50 287Q262 246 554 286L574 311H34Z", leaf) +
      repeat(2, (i) =>
        at(
          b(-10, 24, 20, 73, white) +
            b(-39, 90, 78, 11, navy) +
            at(panel, 0, 0),
          221 + i * 205,
          186,
          1.05,
        ),
      ) +
      at(breeze, 344, 55, 1.15),
  ],
  [
    "Close a simple circuit",
    "switch battery lamp light bulb conductor electricity",
    p("M121 123V67H257V118M121 232V282H448V216", "none", 5) +
      at(battery, 121, 176) +
      at(bulb, 448, 146, 1.02) +
      p("M323 118V202H423", "none", 5) +
      b(239, 99, 102, 38, ivory, 10) +
      p("M257 118H323", "none", 7) +
      d(257, 118, 7, red) +
      d(323, 118, 7, red) +
      p("M191 52l13 15l-13 14M271 267l-14 15l14 13", "none", 4),
  ],
  [
    "Store energy for the night",
    "solar storage rechargeable battery sun moon night",
    at(sunshine, 95, 86) +
      at(panel, 106, 226, 0.81) +
      p(
        "M76 143V178M109 143V178M144 143V178M187 219H258M245 206l13 13l-13 13",
        "none",
        4,
      ) +
      at(battery, 300, 195, 1.16) +
      p("M343 219H397M384 206l13 13l-13 13", "none", 4) +
      at(bulb, 487, 213, 0.83) +
      p(
        "M472 21C417 48 457 111 521 79C507 141 388 103 417 42Q431 16 472 21Z",
        blue,
      ) +
      repeat(3, (i) =>
        at(p("M0-10V10M-10 0H10"), 501 + i * 27, 27 + (i % 2) * 22),
      ),
  ],
);
// Six hand-composed wetland lessons. The foreground silhouettes are drawn last.
const lily11 =
  p("M0 0C-71-31-47-62-10-26L0-43L10-26C51-63 62-29 0 0Z", "#ffd3cc") +
  p("M0 0Q-28-17 0-51Q28-17 0 0Z", red) +
  p("M-60 0Q-34-14-10-2L-3 6L5-2Q53-12 61 4Q43 26-15 20Q-60 19-60 0Z", leaf);
const fish11 =
  p("M-44 0Q-14-40 39-7L64-23L56 0L64 23L39 7Q-8 42-44 0Z", gold) +
  p("M-18-17Q-5 0-18 19M9-18L22-32L35-10Z", red) +
  d(-28, -3, 3, navy) +
  p("M-4-6Q4 0-4 6M10-6Q18 0 10 6");
const glass11 =
  p("M45 42L113 93Q124 108 105 115L35 59Z", navy) +
  d(0, 0, 71, ivory) +
  d(0, 0, 60, blue) +
  p("M-43-17Q-41-38-15-44", "none", 5);
const wing11 =
  p("M0 0Q-30-59-65-35Q-76-17-42-8Q-63 18-24 19Z", ivory) +
  p("M-48-11L-14-4M-54-26L-9-4");
const fly11 =
  at(wing11, 0, 0) +
  at(wing11, 0, 0, 1, 0, true) +
  p("M-5 0Q-2-24 6 1L3 57Q-6 72-5 0Z", leaf) +
  d(-6, -12, 6, navy) +
  d(6, -12, 6, navy);
const bird11 =
  p("M-40 96L-45 152H-61M-18 98L-9 153H-26", "none", 4) +
  p(
    "M-114 85Q-62 94-21 58Q9 47-10 12Q-29-12-5-26Q13-37 26-20Q31-11 17-6L9-5Q46 72-4 96Q-58 123-114 85Z",
    white,
  ) +
  p("M-94 91Q-42 35-11 72Q-49 90-94 91Z", ivory) +
  d(11, -19, 3, navy) +
  p("M23-20L84-9L22-9Z", gold);
const guide11 = b(35, 28, 333, 222, ivory, 9) + b(49, 42, 305, 195, white, 6);
scenes.push(
  [
    "A lotus at the lake",
    "lotus wetland loktak flowers aquatic plants",
    hills +
      water +
      at(hut, 58, 86, 0.74) +
      at(reeds, 70, 310, 1.47) +
      at(reeds, 527, 303, 1.22) +
      at(lily11, 390, 212, 0.71) +
      at(lily11, 218, 273, 1.52) +
      at(fly11, 313, 124, 0.75, 18),
  ],
  [
    "Dragonfly field notes",
    "insects wings wetland science observation magnifier",
    wall +
      guide11 +
      at(glass11, 171, 131, 0.91) +
      at(fly11, 168, 128, 0.69, -25) +
      p("M269 70h65M269 85h43M269 100h55") +
      at(fig(1, "Pointing", 0, 0), 519, 72, 1.12, 0, true),
  ],
  [
    "Shelter for small fish",
    "pond underwater food chain ecology fish",
    p("M15 66Q169 40 274 62T585 57V310H15Z", blue) +
      p("M15 289Q143 231 300 280T585 255V318H15Z", ivory) +
      repeat(5, (i) =>
        at(reeds, 55 + i * 27, 272 - (i % 2) * 6, 1 + i * 0.24),
      ) +
      at(lily11, 133, 61, 0.93) +
      at(fish11, 287, 158, 1.45) +
      at(fish11, 436, 224, 0.86, 10, true) +
      at(fish11, 477, 141, 0.65, -8, true) +
      repeat(3, (i) => d(207 - (i % 2) * 16, 148 - i * 30, 5 + i * 2, white)) +
      at(reeds, 518, 285, 1.38),
  ],
  [
    "A heron in the shallows",
    "water birds fishing birdwatching shallow water",
    hills +
      water +
      at(hut, 82, 98, 0.61) +
      at(bird11, 334, 117, 1.08) +
      at(fish11, 424, 278, 0.66, -6, true) +
      p("M254 286h57m18 4h45M211 251h45") +
      at(reeds, 77, 288, 1.7) +
      at(lily11, 159, 298, 0.68) +
      at(reeds, 524, 315, 1.52),
  ],
  [
    "Classroom food chain",
    "predator prey wildlife pond food chain teaching lesson",
    wall +
      guide11 +
      at(fly11, 111, 95, 0.62) +
      at(fish11, 265, 97, 0.69) +
      at(bird11, 251, 157, 0.42) +
      p("M166 92H211l-11-10m11 10l-11 10M263 123v16l-7-7m7 7l7-7", "none", 3) +
      at(fig(0, "Presenting", 0, 0), 494, 88, 1.04, 0, true),
  ],
  [
    "Record the wetland survey",
    "bird counts observation notebook ecology student research",
    wall +
      b(258, 35, 279, 245, white, 13) +
      repeat(6, (i) => b(275 + i * 45, 26, 10, 24, navy, 4)) +
      p("M270 119H523M270 193H523M375 60V266") +
      at(bird11, 333, 74, 0.26) +
      at(fly11, 320, 152, 0.45) +
      at(fish11, 318, 234, 0.53) +
      repeat(3, (j) =>
        repeat([3, 5, 4][j], (i) =>
          at(p("M0 0L-3 24", "none", 4), 402 + i * 23, 76 + j * 72),
        ),
      ) +
      fig(3, "Writing", 128, 99, 1.05),
  ],
);
// Seed-to-harvest sequence. Order the layers from distant context to focal detail.
const pot12 =
  p("M-48 0H48L33 66H-33Z", red) +
  b(-54, -10, 108, 19, gold, 6) +
  p("M-38 24H38M-36 34H36");
const sprout12 =
  p(
    "M0 0Q-7-43 4-85M0-38Q-45-29-52-71Q-15-76 0-38M0-58Q8-106 54-97Q44-58 0-58",
    leaf,
  ) + p("M-33-59L0-38M0-58L34-85");
const fruit12 = repeat(3, (i) =>
  at(
    d(0, 0, 19, red) +
      p("M0-16l-13-8 11 2 2-10 4 11 10-3Z", leaf) +
      p("M-11-3q1-6 6-7", white),
    i * 39,
    (i % 2) * -14,
  ),
);
const lens12 =
  d(0, 0, 104, white) +
  d(0, 0, 97, ivory) +
  p("M71 79l47 49 13-14-49-47Z", navy);
const bench12 =
  wall +
  b(192, 241, 370, 19, gold, 4) +
  b(210, 260, 22, 48, ivory) +
  b(519, 260, 22, 48, ivory);
scenes.push(
  [
    "Inside a seed",
    "botany seed diagram germination",
    wall +
      fig(2, "Presenting", 117, 88, 1.1) +
      at(lens12, 366, 137) +
      p("M322 174C270 130 356 44 408 93C455 128 389 225 322 174Z", gold) +
      p(
        "M332 164C296 135 358 66 397 103Q360 99 366 132Q376 165 332 164Z",
        white,
      ) +
      p("M372 135Q389 143 403 121Q382 115 372 135L355 156", leaf),
  ],
  [
    "Prepare the nursery",
    "sowing soil plant pots",
    bench12 +
      fig(3, "Standing", 112, 95, 1.05) +
      repeat(3, (i) =>
        at(p("M-47-8Q-14-45 47-8Z", navy) + pot12, 252 + i * 123, 182, 0.85),
      ) +
      p("M245 98Q281 37 342 70L309 124Z", gold) +
      p("M260 94L309 77M269 101l32-12") +
      repeat(4, (i) => d(251 + 8 * i, 111 + 11 * i, 4, red)),
  ],
  [
    "Root and shoot",
    "germination root development soil",
    wall +
      fig(2, "Presenting", 122, 94, 1.09) +
      at(lens12, 369, 139) +
      p(
        "M279 144Q311 130 362 143T459 144Q436 230 369 230Q296 219 279 144Z",
        gold,
      ) +
      at(sprout12, 368, 145, 0.84) +
      p("M368 142Q383 171 362 209M372 168l-28 14m28-5 21 13m-25 4-12 1"),
  ],
  [
    "Water the seedlings",
    "gardening irrigation watering can",
    bench12 +
      fig(3, "Standing", 116, 92, 1.09) +
      at(sprout12 + pot12, 421, 174) +
      p(
        "M184 56Q142 95 186 109M185 54L261 38L276 80L335 45L341 57L274 115L209 135Z",
        blue,
      ) +
      p("M326 39l21 26M346 56l6 10m4 8 4 9m-18-15 3 11m4 8 4 12"),
  ],
  [
    "Measure plant growth",
    "ruler graph experiment heights science",
    bench12 +
      fig(2, "Writing", 104, 96, 1.08) +
      repeat(3, (i) =>
        at(
          at(sprout12, 0, 0, 0.56 + i * 0.38) + pot12,
          246 + i * 107,
          183,
          0.85,
        ),
      ) +
      b(510, 36, 27, 204, gold) +
      repeat(16, (i) => p("M510 " + (47 + i * 12) + "h" + (i % 4 ? 9 : 18))),
  ],
  [
    "Tomato harvest",
    "farmer vegetables basket food market",
    hills +
      fig(3, "Presenting", 117, 91, 1.14) +
      at(sprout12, 444, 285, 2.3) +
      at(fruit12, 399, 185) +
      p("M181 237Q245 51 343 237", "none", 8) +
      at(fruit12, 211, 224, 1.3) +
      p("M174 231H355L323 305H205Z", gold) +
      p(
        "M190 257H340M200 280H330M210 232l20 72m15-72 6 72m30-72-5 72m39-72-19 72",
      ),
  ],
);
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
