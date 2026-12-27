// Six trades. Each figure has a separate silhouette and tool gesture.
const {
  art,
  at,
  path: p,
  dot: d,
  box: b,
  room,
  tree,
  plant,
  clock,
  windowArt,
  shelf,
} = require("./sketchbook.cjs").modules;
const navy = "#334562",
  ice = "#a8d9f5",
  coral = "#fc9572",
  paper = "#fff",
  gold = "#ffd071",
  mint = "#75cdb8",
  clay = "#bd744e",
  sand = "#ffca95";
const wheel = (x, y) =>
  d(x, y, 37) +
  d(x, y, 31, ice) +
  d(x, y, 5) +
  at(p("M0-30V30M-30 0H30M-22-22L22 22M-22 22L22-22"), x, y);
const people = [
  [
    "Tara at the wheel",
    "pottery ceramic craft",
    b(15, 147, 68, 19, gold) +
      p(
        "M24 166L19 218M74 166L79 218M45 148L98 151L108 205H84L71 175H32Z",
        navy,
      ) +
      p("M28 148Q19 67 55 61Q90 61 88 145Z", coral) +
      d(63, 40, 26, clay) +
      d(28, 25, 18, navy) +
      p("M33 64Q14 21 48 12Q87 3 91 38Q72 37 56 27L47 54Z", navy) +
      p(
        "M67 51Q72 56 79 51M72 38H80M45 91Q51 131 117 119L119 105L71 98L67 80",
        clay,
      ) +
      b(95, 140, 97, 12, mint) +
      p("M130 152L121 211H171L157 152Z", navy) +
      p(
        "M113 138Q98 122 120 102Q131 92 116 81H169Q154 91 166 105Q187 127 170 138Z",
        gold,
      ) +
      p("M121 100H164M109 119Q140 126 176 119M83 204H108L123 215H82Z", paper) +
      d(117, 110, 9, clay),
  ],
  [
    "Ibo on delivery",
    "courier cycling bicycle",
    wheel(46, 175) +
      wheel(179, 175) +
      p(
        "M46 175L78 112L110 175H46L150 122L78 127M179 175L143 87H162M60 112H94",
        "none",
        5,
      ) +
      b(11, 40, 54, 62, gold) +
      p("M16 56H60M33 40V65H45V40", paper) +
      p("M69 104L105 88L142 115L111 163L94 154L115 124L71 125Z", navy) +
      p("M62 102Q67 41 109 39L129 64L101 103Z", mint) +
      d(129, 37, 23, clay) +
      p("M101 34Q104-1 140 12Q154 16 156 32L119 28L114 44Z", coral) +
      p(
        "M117 15L123 27M138 39H143M136 51L143 49M99 64L125 94L158 92Q170 86 158 79L135 78L119 56",
        clay,
      ) +
      p("M95 153L112 161L126 176H87Z", paper),
  ],
  [
    "Nina explores space",
    "astronaut excited flight",
    b(16, 74, 86, 97, ice) +
      p("M54 135L35 192L69 201L95 161L125 190L151 165L115 127Z", paper) +
      p(
        "M38 176L75 187M116 178L145 156M29 195L70 207L64 218L14 204ZM121 193L154 165L170 172L134 207Z",
        coral,
      ) +
      p(
        "M55 78L19 122L39 138L57 120L52 151H126L121 102L162 74L145 53L105 75Z",
        paper,
      ) +
      d(155, 54, 17, gold) +
      d(25, 134, 16, gold) +
      d(82, 51, 47, paper) +
      b(44, 22, 76, 59, navy, 24) +
      d(83, 53, 26, sand) +
      p("M66 48Q72 40 77 48M89 48Q94 40 99 48M73 59H95Q85 81 73 59Z", paper) +
      b(66, 105, 43, 27, ice) +
      d(76, 118, 4, coral) +
      p("M87 114H101M87 121H99M53 141H124M133 87L119 69"),
  ],
  [
    "Ravi at the loom",
    "weaver textile senior",
    b(8, 115, 201, 89, gold) +
      p("M18 204V221M199 204V221M65 119Q56 70 100 64Q147 61 154 120Z", ice) +
      d(111, 42, 31, clay) +
      p(
        "M80 49Q65 6 106 5Q136 2 143 31Q125 13 91 29ZM86 53Q115 68 139 52Q134 92 109 85Q89 79 86 53",
        paper,
      ) +
      d(100, 43, 10) +
      d(127, 43, 10) +
      p(
        "M110 42H117M97 44H101M125 44H129M106 67Q116 73 123 65M42 125V192M59 125V192M75 125V192M141 125V192M158 125V192M175 125V192",
      ) +
      b(78, 122, 61, 99, coral) +
      p(
        "M79 158L91 142L108 157L123 142L138 158M79 183H138M79 192H138M79 200H138",
      ) +
      p(
        "M67 87L35 110Q25 125 42 131L89 118L82 105L58 110L77 99M147 87L184 113Q192 129 167 127L127 118L132 103L159 109L140 97",
        clay,
      ),
  ],
  [
    "Mei under the lights",
    "musician cello concert",
    p("M28 208L43 112L119 115L142 207H119L86 155L59 208Z", navy) +
      p("M34 110Q24 57 71 55Q113 54 121 125Z", mint) +
      d(72, 40, 27, sand) +
      p("M42 76Q9 15 55 9Q103-7 109 50L78 24Q55 49 42 76Z", navy) +
      p("M60 46Q65 51 70 44M80 44Q85 49 90 42M72 55L83 53") +
      p(
        "M126 217V177M101 199Q70 188 91 156Q109 140 95 126Q75 97 116 95L145 99Q172 112 150 133Q138 144 157 165Q178 202 134 201Z",
        coral,
      ) +
      p("M116 139L137 27L149 29L131 139Z", navy) +
      d(144, 22, 8, gold) +
      p("M118 141L120 191L128 141M108 161H137M26 99L183 159", "none", 4) +
      d(61, 111, 11, sand) +
      d(134, 77, 11, sand),
  ],
  [
    "Zia checks the crop",
    "farmer kneeling gardening",
    p("M57 123Q16 120 35 157L88 196H26L24 212H139L111 157Z", navy) +
      p(
        "M86 192L55 157Q76 149 94 173M42 117Q61 48 108 63L130 91L98 145Z",
        gold,
      ) +
      d(124, 57, 28, clay) +
      p("M43 40L89 28Q100-4 137 14L152 41L190 56Q112 58 43 40Z", gold) +
      p(
        "M90 28L152 41M128 65H135M138 75L145 71M74 104Q85 169 163 183L170 168L119 142L99 99",
        clay,
      ) +
      p("M144 214Q176 181 211 214Z", coral) +
      p(
        "M183 201Q192 132 156 124Q143 157 184 163Q188 130 213 140Q209 165 185 174",
        mint,
      ),
  ],
];
const backdrops = [
  room +
    at(windowArt, 45, 38) +
    b(388, 50, 145, 218, ice) +
    [0, 1, 2]
      .map((j) =>
        at(
          p("M0 0H136M16-4Q4-22 23-32V-45H52V-32Q69-21 56-4Z", coral) +
            b(85, -43, 33, 40, gold),
          392,
          115 + j * 66,
        ),
      )
      .join(""),
  b(20, 60, 142, 202, ice) +
    b(437, 34, 143, 230, coral) +
    p(
      "M20 109H162M20 160H162M20 212H162M75 60V260M123 60V260M477 34V263M538 34V263M437 90H580M437 154H580M437 212H580M13 303H584",
    ) +
    at(tree, 386, 265, 0.74),
  d(464, 90, 61, ice) +
    p("M373 122Q512 20 561 58Q482 140 373 122Z", gold) +
    p("M12 292Q120 246 258 281Q417 225 587 277V326H12Z", mint) +
    d(122, 69, 13, gold) +
    p("M68 112V152M48 132H88M347 30V66M329 48H365M504 178V221M483 200H524"),
  room +
    at(plant, 78, 277) +
    [0, 1, 2]
      .map((j) =>
        at(
          b(0, 0, 48, 176, [gold, coral, ice][j]) +
            p("M1 25L24 55L47 25M1 100L24 130L47 100M1 152H47"),
          380 + j * 57,
          36,
        ),
      )
      .join(""),
  p(
    "M14 15H586V288H532Q462 137 553 82Q320 19 47 82Q147 155 69 288H14Z",
    coral,
  ) +
    p(
      "M13 288H587M37 24Q29 157 83 174M568 24Q568 151 518 169M139 111V49L200 35V92M425 156V89L474 79V139",
    ) +
    [
      [126, 110],
      [187, 92],
      [412, 156],
      [461, 139],
    ]
      .map((a) => d(...a, 12, navy))
      .join(""),
  d(489, 64, 38, gold) +
    p("M13 160Q172 15 303 130Q453 47 587 168V303H13Z", mint) +
    p("M14 231Q297 162 587 224V319H14Z", sand) +
    at(tree, 78, 220) +
    at(tree, 517, 212, 0.78) +
    p("M59 317L170 208M124 317L205 205M511 317L426 205M568 317L464 205"),
];
module.exports = (add) =>
  people.forEach(([name, tags, body], i) => {
    add(
      "folio-" + i,
      name,
      "Character activities",
      "Sketch",
      "folio character " + tags,
      art(body, "0 0 224 228"),
    );
    add(
      "folio-place-" + i,
      [
        "Ceramics workshop",
        "City parcel route",
        "Landing on the moon",
        "Weaving studio",
        "Cello recital",
        "The first planting",
      ][i],
      "Scenes",
      "Sketch",
      "folio scene " + tags,
      art(
        backdrops[i] + at(body, i === 2 ? 137 : 185, i === 2 ? 42 : 68, 1.04),
        "0 0 600 340",
      ),
    );
  });
