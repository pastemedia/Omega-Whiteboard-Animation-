// Reusable hand-authored motifs and compositions, generated at build time.
const {
  rig: { profile, character, moods, actions },
  modules: {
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
  },
} = require("./sketchbook.cjs");
const themes = {
  "Business and finance": {
    Growth:
      "M-30 24H32M-26 18V7h10v11M-6 18V-3H4v21M16 18v-36h10v36M-28 -4L-7 -20L5 -14L29 -32M13 -32h16v14",
    Rupee: "M-20 -26H21M-20 -12H21M-9 -26Q22 -8 -5 1H-20L9 29",
    Savings:
      "M-30 4Q-26 -20 3 -18L18 -27L18 -15L29 -8V7L22 11L18 24H9L7 17H-10L-13 24H-22V13ZM-11 -8H3M16 -5v2M-29 -2q-9 0 -6 -8",
    Portfolio:
      "M-32 -14H32V24H-32ZM-11 -14v-10h22v10M-31 -1Q0 11 31 -1M-5 2v7H5V2",
    Target:
      "M0 -26A26 26 0 1 0 26 0M0 -14A14 14 0 1 0 14 0M0 0L29 -29M16 -28v12h13",
    Store:
      "M-26 1V25H26V1M-22 -23H22L32 -3Q24 9 16 -3Q8 9 0 -3Q-8 9 -16 -3Q-24 9 -32 -3ZM-13 25V8H0V25",
    Bank: "M-32 -10L0 -28L32 -10ZM-22 -5v21M-8 -5v21M8 -5v21M22 -5v21M-28 20H28M-33 26H33",
    Contract:
      "M-22 -30H8L22 -16V30H-22ZM8 -30v14H22M-14 -5H9M-14 3H5M-12 20q5 -19 7 -3q6 -6 7 0h10",
    Wallet: "M-29 -14L12 -29L19 -14M-29 -14H27V23H-29ZM27 -2H9V11H27M16 4h1",
    Deadline:
      "M-23 -10A25 25 0 1 0 23 -10A25 25 0 0 0 -23 -10M0 -16V2L13 9M-8 -30H8",
  },
  Education: {
    Reading:
      "M-31 -20Q-8 -23 0 -13Q10 -23 31 -20V21Q10 18 0 26Q-9 18 -31 21ZM0 -13V24M-24 -8l17 4M7 -4l17 -4",
    Graduation: "M-35 -9L0 -26L35 -9L0 7ZM-22 -1V13Q0 28 22 13V-1M33 -8V17",
    Chemistry:
      "M-11 -28H11M-7 -28V-5L-26 24Q-27 28 -20 28H20Q27 28 26 24L7 -5V-28M-15 8Q-4 2 15 8M-7 17h1M5 11h1",
    Maths:
      "M-28 -15H-6M-17 -26v22M6 -15H28M-24 7l15 15M-9 7l-15 15M7 9H27M7 20H27",
    Geography:
      "M0 -27A27 27 0 1 1 -1 -27ZM0 -27C-21 -14 -20 14 0 27C20 14 21 -14 0 -27M-27 0H27M-22 -14H22M-22 14H22",
    Pencil:
      "M-28 28L-23 7L13 -29L29 -13L-7 23ZM-23 7l16 16M6 -22l16 16M-16 14L14 -14",
    School:
      "M-30 26V-6L0 -25L30 -6V26ZM-7 26V6H7V26M-21 0v6M21 0v6M0 -25v-9h15",
    Award:
      "M0 -29A18 18 0 1 0 1 -29ZM-12 3L-20 28L-5 22L8 31L14 2M-8 -10l5 6 11 -13",
    Geometry: "M-28 -28V26H26ZM-17 -2V15H0ZM-28 -18h6M-28 -8h6M-28 2h6",
    Idea: "M-10 12C-43 -22 4 -41 17 -17Q25 -3 10 12ZM-9 19H9M-6 26H6M-26 0h-7M26 0h7",
  },
  Healthcare: {
    Heart:
      "M0 28C-57 -12 -20 -39 0 -17C20 -39 57 -12 0 28ZM-21 0H-8L-4 -8L4 9L10 0H20",
    Medicine:
      "M-25 3L3 -25C17 -39 39 -17 25 -3L-3 25C-17 39 -39 17 -25 3ZM-11 -11L11 11",
    Clinic: "M-26 -26H26V27H-26ZM-7 27V11H7V27M-12 -8H12M0 -20V4",
    Mask: "M-23 -17Q0 -9 23 -17V10Q0 31 -23 10ZM-23 -14Q-41 -7 -23 9M23 -14Q41 -7 23 9M-14 -3H14M-12 6H12",
    FirstAid: "M-31 -16H31V25H-31ZM-10 -16v-9h20v9M-12 4H12M0 -8V16",
    Syringe:
      "M-21 7L8 -22L22 -8L-7 21ZM-14 14L-29 29M15 -15L25 -25M19 -31l12 12M-8 -6l7 7M1 -15l7 7",
    Pulse: "M-35 2H-21L-14 -11L-4 22L6 -25L15 10L21 2H35",
    Hydration:
      "M0 -31C-8 -16 -25 2 -21 14C-14 36 14 36 21 14C25 2 8 -16 0 -31ZM-12 9Q-11 18 -4 19",
  },
  Technology: {
    Laptop:
      "M-26 12V-23H26V12ZM-26 12L-35 22H35L26 12M-8 -13L-16 -5L-8 3M8 -13L16 -5L8 3",
    Phone: "M-16 -30H16V30H-16ZM-16 16H16M-6 -23H6M0 22v1",
    Robot:
      "M-27 -16H27V21H-27ZM0 -16V-29M-5 -29H5M-13 -5v5M13 -5v5M-12 11H12M-33 -6V9M33 -6V9",
    Wifi: "M-34 -11Q0 -41 34 -11M-24 0Q0 -21 24 0M-14 11Q0 -2 14 11M-3 20Q0 17 3 20L0 24Z",
    Chip: "M-21 -21H21V21H-21ZM-10 -10H10V10H-10ZM-10 -30v9M10 -30v9M-10 21v9M10 21v9M-30 -10h9M-30 10h9M21 -10h9M21 10h9",
    Cloud:
      "M-19 17C-40 17 -36 -7 -20 -8C-12 -34 17 -30 21 -7C40 -6 36 17 20 17ZM0 8V-12M-8 -4L0 -12L8 -4",
    Battery: "M-31 -17H26V17H-31ZM26 -8h6V8h-6M-19 -7V7M-7 -7V7M5 -7V7",
    Camera:
      "M-32 -13H-13L-8 -22H9L14 -13H32V24H-32ZM0 -6A12 12 0 1 1 -1 -6ZM22 -5h2",
  },
  "India and Northeast": {
    Diya: "M-32 3Q0 14 32 3Q0 48 -32 3ZM0 1Q-18 -8 3 -29Q1 -21 9 -13Q12 -3 0 1M-18 -10l-6 -6M18 -10l6 -6",
    Lotus:
      "M0 20Q-22 0 0 -29Q22 0 0 20ZM0 20Q-27 19 -28 -14L-9 -4M0 20Q27 19 28 -14L9 -4M-32 26H32",
    "Pung drum":
      "M-27 -13Q-5 -26 27 -13V13Q-6 26 -27 13ZM-27 -13Q-36 0 -27 13Q-19 0 -27 -13M27 -13Q34 0 27 13M-18 -15L-10 17L0 -18L10 17L19 -15",
    "Loktak phumdi":
      "M-34 10Q-26 -1 -9 3Q17 -6 34 10Q0 29 -34 10ZM-12 2V-12H12V2M-19 -12L0 -26L19 -12ZM-30 24H-7M4 24H24",
    "Bamboo basket":
      "M-28 -10H28L18 26H-18ZM-19 -10Q0 -46 19 -10M-22 0H22M-19 11H19M-14 -10L-7 26M0 -10V26M14 -10L7 26",
    "Weaving loom":
      "M-27 -31V31M27 -31V31M-27 -23H27V21H-27ZM-16 -23V21M-8 -23V21M0 -23V21M8 -23V21M16 -23V21M-27 -6H27M-27 6H27",
    "Sangai deer":
      "M-16 -4Q0 -15 16 -4Q11 30 0 29Q-11 30 -16 -4ZM-11 -7Q-33 -20 -28 -32M11 -7Q33 -20 28 -32M-19 -14v-15M19 -14v-15M-7 5h1M7 5h1M-4 20h8",
    "Tea garden":
      "M0 28Q-4 -9 28 -25Q31 0 1 7M-1 15Q-28 16 -31 -11Q-10 -12 -1 15M-16 26H15",
    "Stilt house":
      "M-23 9V-9H23V9ZM-31 -9L-14 -24H14L31 -9ZM-20 9V27M20 9V27M-7 9V-4H6V9M-7 9L-16 27M6 9L-3 27M-11 16H3",
    "Polo mallet": "M-31 12L-10 25M-20 18L12 -30M18 6A10 10 0 1 1 17 6Z",
  },
};
const carriers = {
  Backpack:
    "M-48 59V-17Q-48 -66 0 -61Q48 -66 48 -17V59ZM-18 -57V-72H18V-57M-43 36H43V59H-43Z",
  Mug: "M-48 -44H48V32Q45 54 0 54Q-45 54 -48 32ZM48 -32Q91 -32 68 8L48 16M-60 60H60",
  Shirt:
    "M-44 -52L-18 -60Q0 -31 18 -60L44 -52L75 -23L55 -5L44 -14V61H-44V-14L-55 -5L-75 -23Z",
  Notebook: "M-51 -62H48V62H-51ZM-40 -62V62M-57 -37h22M-57 0h22M-57 37h22",
  Tote: "M-52 -38H52L45 57H-45ZM-25 -25V-44Q0 -100 25 -44V-25",
  Placard: "M-66 -43H66V43H-66ZM-6 43V75H6V43",
  Screen: "M-68 -47H68V47H-68ZM-7 47V63H7V47M-35 63H35",
  Medal: "M0 -49A49 49 0 1 1 -1 -49ZM-22 44L-34 75L0 62L34 75L22 44",
  "Phone case": "M-41 -70H41V70H-41ZM-34 -61h20v17h-20ZM-11 56H11",
  Cushion: "M-56 -56Q0 -44 56 -56Q44 0 56 56Q0 44 -56 56Q-44 0 -56 -56Z",
  Envelope:
    "M-65 -44H65V44H-65ZM-65 -44L-31 -20M65 -44L31 -20M-65 44L-35 16M65 44L35 16",
  Stamp:
    "M-53 -57H53V57H-53ZM-44 -47H44V47H-44ZM-54 -39h-8M-54 -19h-8M-54 1h-8M-54 21h-8M-54 41h-8",
  "Desk calendar":
    "M-53 -53H53V54H-53ZM-53 -36H53M-30 -63v18M30 -63v18M-63 55H63",
  "Travel case":
    "M-68 -49H68V49H-68ZM-21 -49V-63H21V-49M-51 -49V49M51 -49V49M-53 49v10M53 49v10",
  "Shop sign": "M-64 -41H64V41H-64ZM-50 -41L0 -68L50 -41",
  "Storage jar": "M-43 -47H43V55H-43ZM-48 -60H48V-47H-48ZM-43 39H43",
  "Gift carton":
    "M-53 -38H53V59H-53ZM-60 -57H60V-38H-60ZM0 -57Q-48 -83 -24 -56M0 -57Q48 -83 24 -56",
  "Wall clock":
    "M0 -62A62 62 0 1 1 -1 -62ZM0 -54v10M54 0H44M0 54V44M-54 0h10M-33 33L0 42L31 32",
  "Presentation slide":
    "M-66 -49H66V49H-66ZM0 49V72M-37 72L0 49L37 72M-73 -49H73",
  "Speech bubble":
    "M-50 -45Q-66 -45 -66 -30V29Q-66 45 -50 45H-31L-47 67L-3 45H50Q66 45 66 29V-30Q66 -45 49 -45Z",
};
module.exports = function (add) {
  let n = 0;
  const put = (name, cat, svg, tags = "") =>
    add("edition-" + n++, name, cat, "Sketch", tags, svg);
  const motifs = Object.entries(themes).flatMap(([theme, icons]) =>
    Object.entries(icons),
  );
  motifs.push(
    ["Star", "M0 -32L10 -9L34 -8L16 9L21 30L0 19L-21 30L-16 9L-34 -8L-10 -9Z"],
    ["Smile", "M0 -28A28 28 0 1 1 -1 -28ZM-10 -8v4M10 -8v4M-14 7Q0 27 14 7"],
    ["Mountains", "M-35 22L-10 -24L4 0L14 -14L35 22ZM-17 -10L-10 -5L-3 -10"],
    [
      "Music",
      "M-18 16V-19L20 -28V10M-18 16a9 6 0 1 1 -1 -1M20 10a9 6 0 1 1 -1 -1",
    ],
  );
  for (const [object, shape] of Object.entries(carriers))
    for (const [motif, d] of motifs)
      put(
        object + " · " + motif,
        "Objects and props",
        art(
          path(shape, "#ffedd4", 3) + path(d, "none", 3.4),
          "-86 -86 172 172",
        ),
      );
  const poses = actions.filter((_, i) => i < 12 || (i >= 22 && i < 30)),
    activities = actions.filter((a) => !poses.includes(a));
  for (let i = 0; i < 50; i++) {
    const c = profile(i),
      draw = (a) => character(c, a).replace(/^<svg[^>]*>|<\/svg>$/g, "");
    for (const a of actions)
      put(
        c.name + " · " + a,
        poses.includes(a) ? "Character poses" : "Character activities",
        character(c, a),
        c.age + " " + a,
      );
    if (i < 30)
      for (let m = 0; m < moods.length; m++)
        put(
          c.name + " · " + moods[m],
          "Expressions",
          character({ ...c, mood: m }, "Standing", 0, 0, true),
        );
    for (const [theme, icons] of Object.entries(themes))
      Object.entries(icons).forEach(([title, d], j) => {
        const who =
          theme === "India and Northeast" ? { ...c, traditional: true } : c;
        const person = character(
          who,
          ["Pointing", "Presenting", "Teaching", "Talking", "Thinking"][i % 5],
        ).replace(/^<svg[^>]*>|<\/svg>$/g, "");
        put(
          title + " · " + c.name,
          theme,
          art(
            at(person, 81, 65) +
              box(204, 16, 148, 123, "#f1f9ff", 10) +
              at(path(d, "none", 2.9), 278, 78, 1.65) +
              path("M210 157H348M210 169H305"),
            "0 0 365 260",
          ),
          "explain " + theme,
        );
      });
    const sets = [
      ["Classroom talk", room + at(board, 255, 34), "Teaching"],
      [
        "Library study",
        room + at(shelf, 28, 49) + at(shelf, 418, 49) + at(clock, 291, 45),
        "Reading",
      ],
      [
        "Home office",
        room + at(windowArt, 325, 30) + at(plant, 507, 300),
        "Working",
      ],
      [
        "Garden walk",
        field + at(tree, 50, 263) + at(tree, 556, 249),
        "Walking",
      ],
      ["Market day", at(stall, 258, 55) + room, "Shopping"],
      [
        "Park exercise",
        field + at(tree, 100, 260) + at(plant, 482, 295),
        "Exercise",
      ],
      [
        "Art studio",
        room + at(windowArt, 64, 41) + at(plant, 515, 298),
        "Painting",
      ],
      [
        "Office call",
        room + at(board, 280, 48) + at(deskArt, 282, 221) + at(books, 390, 185),
        "Calling",
      ],
      [
        "Garden care",
        field + at(tree, 537, 263) + at(plant, 110, 292) + at(plant, 177, 292),
        "Gardening",
      ],
      [
        "Field photography",
        field + at(tree, 53, 256) + at(tree, 135, 262, 0.7),
        "Photographing",
      ],
      [
        "Award ceremony",
        room + at(clock, 300, 45) + at(plant, 88, 286) + at(plant, 515, 292),
        "Winning",
      ],
      [
        "Study break",
        room + at(windowArt, 60, 29) + at(shelf, 436, 74),
        "Drinking",
      ],
    ];
    sets.forEach(([title, body, a], j) => {
      const x = [135, 280, 175, 260, 124, 312, 320, 134, 290, 372, 280, 291][j];
      const companion = character(
        profile((i + 7 + j) % 50),
        ["Listening", "Waving", "Standing", "Talking"][i % 4],
      ).replace(/^<svg[^>]*>|<\/svg>$/g, "");
      put(
        title + " · " + c.name,
        "Scenes",
        art(
          body +
            at(draw(a), x, 103, 1.07) +
            ([3, 5, 10].includes(j)
              ? at(companion, 450, 129, 0.95, 0, true)
              : ""),
          "0 0 600 340",
        ),
        a + " " + c.age,
      );
    });
  }
  if (n !== 6000) throw Error("Invalid series count " + n);
};
