const fs = require("fs"),
  { DatabaseSync } = require("node:sqlite");
fs.mkdirSync("dist",{recursive:true});
const temp = "dist/library-" + process.pid + ".tmp";
const db = new DatabaseSync(temp);
let closed = false;
try {
db.exec(
  "drop table if exists art; create virtual table art using fts5(id UNINDEXED,name,category,style,tags,svg UNINDEXED);begin",
);
const insert = db.prepare("insert into art values(?,?,?,?,?,?)");
function add(id, name, category, style, tags, svg) {
  insert.run(
    id,
    name.replaceAll("-", " "),
    category || "General",
    style,
    tags,
    svg,
  );
}
require('./sketchbook.cjs')(add);
require('./originals.cjs')(add);
require('./valley.cjs')(add);
require('./characters.cjs')(add);
require('./semiflat.cjs')(add);
const drawings = {
  Diya: [
    "India & Culture",
    "diwali festival lamp light deepavali celebration",
    `<path fill="#ffbd58" d="M98 96C51 71 104 50 102 12C131 50 144 74 98 96Z"/><path fill="#ef8052" d="M17 96Q97 124 183 96Q153 180 59 156Q34 146 17 96Z"/><path d="M50 113L68 139L86 119L103 141L120 118L136 133L151 113M69 173H134M49 42l13 16M150 42l-12 15M157 79l17 -5M27 74l18 5"/>`,
  ],
  "India Gate": [
    "India & Culture",
    "delhi monument architecture landmarks buildings",
    `<path fill="#ffdcad" d="M42 175V86H32V67H43V44H68V23H132V44H157V67H168V86H158V175H125V124A25 25 0 0 0 75 124V175Z"/><path d="M25 176H175M36 67H164M36 86H164M47 45H152M56 105V151M144 105V151M82 34H118M23 187H177"/>`,
  ],
  "Rupee savings": [
    "Finance",
    "india indian money finance bank rupees coins",
    `<path fill="#ffe18c" d="M39 152A73 73 0 1 1 161 152Z"/><path d="M70 52H133M70 73H133M81 52C119 52 130 98 74 98L114 135"/><path fill="#91decb" d="M20 150H180V187H20ZM20 168H180M61 150V187M129 150V187"/>`,
  ],
  Namaste: [
    "India & Culture",
    "hands pose prayer greeting people welcome",
    `<path fill="#ffcda5" d="M31 144L56 114L85 27Q96 11 100 36Q105 11 115 27L144 114L169 144L132 169L100 128L68 169Z"/><path d="M100 34V128M80 113L94 77M120 113L106 77M27 71L44 84M46 40L58 60M173 71L156 84M154 40L142 60"/><path fill="#a4e5dc" d="M16 149L34 131L80 169L63 188ZM184 149L166 131L120 169L137 188Z"/>`,
  ],
  "Happy student": [
    "People",
    "school boy child smile waving person happy children",
    `<circle cx="98" cy="51" r="32" fill="#ffd3ac"/><path d="M67 50Q76 42 82 32Q107 51 130 42M87 52v2M108 52v2M89 63Q98 71 108 62M62 96L39 76L28 36M30 44L18 42M31 45L38 32M138 110L158 140M84 145V183H68M115 145V183H132"/><path fill="#9ae0cc" d="M44 96L64 74L88 86H110L130 89L151 113L132 126L125 115V148H73V111Z"/>`,
  ],
  "Office meeting": [
    "Business",
    "people team meeting conference company discussion",
    `<circle cx="43" cy="78" r="17"/><circle cx="156" cy="78" r="17"/><path fill="#aae2dd" d="M17 139V114Q38 82 65 114V139ZM133 139V114Q156 82 182 114V139Z"/><path d="M11 140H189M34 140V180M166 140V180M78 139L71 111H125L118 139M45 21H155V49H107L80 71L85 49H45ZM65 35H92M111 35H131"/>`,
  ],
  Launch: [
    "Business",
    "rocket spaceship startup idea stars",
    `<path fill="white" d="M55 114Q67 42 150 26Q154 105 86 141Z"/><path fill="#ffac64" d="M115 38Q130 29 150 26Q152 47 146 61Q125 56 115 38ZM59 94Q29 93 22 128L55 117ZM108 127Q105 157 71 166L84 140Z"/><circle cx="108" cy="76" r="16" fill="#8ee4d5"/><path d="M99 75q2 -8 9 -9M49 129q-19 7 -21 32q24 -3 34 -20M64 108l28 25M36 81v-20M26 71h20M169 102v23M157 114h24M71 21v14M64 28h14M19 42l8 6M181 62l-10 6"/>`,
  ],
  "Bright idea": [
    "Education",
    "lightbulb thinking inspiration",
    `<path fill="#ffe198" d="M80 139C79 112 51 111 51 77a49 49 0 0 1 98 0C149 111 121 112 120 139Z"/><path d="M83 151h34M87 163h26M94 174h12M95 138L82 82l18 11l18 -11l-13 56M32 50l-15 -9M30 82H9M31 111l-16 10M168 50l15 -9M170 82h21M169 111l16 10M100 10v6"/>`,
  ],
  Teacher: [
    "Education",
    "school teaching professor student presentation",
    `<path d="M78 30H185V130H99M105 55h54M105 75h31M123 110l37 -23"/><circle cx="55" cy="66" r="22" fill="#ffcf9c"/><path fill="#89dcd6" d="M17 148L26 104Q53 81 84 103L99 115L123 102L131 115L98 137L80 124V151H29L34 122L29 151Z"/><path d="M40 151v37M65 151v37M34 60l20 -12l21 12M46 67h1M62 67h1M49 77q7 5 12 -1"/>`,
  ],
  "Mountain trail": [
    "Backgrounds",
    "landscape nature trees mountains",
    `<circle cx="141" cy="49" r="20" fill="#ffbd66"/><path fill="#b3e9df" d="M8 150L77 39L128 150ZM105 102L137 80L191 150H123"/><path d="M55 76L71 84L80 70L94 79M20 163H176M58 178H120"/>`,
  ],
  "Open book": [
    "Education",
    "reading study school",
    `<path fill="#fff1d8" d="M100 63Q64 35 17 48V146Q60 135 100 161Q140 135 183 146V48Q136 35 100 63V161"/><path d="M34 68q25 -4 48 9M34 89q25 -4 48 9M34 110q25 -4 48 9M166 68q-25 -4 -48 9M166 89q-25 -4 -48 9M166 110q-25 -4 -48 9"/>`,
  ],
  Growth: [
    "Business",
    "finance chart increase sales",
    `<path d="M16 25V173H185"/><path fill="#9ae0cc" d="M36 158V122H60V158ZM87 158V94H111V158ZM138 158V69H162V158Z"/><path d="M34 92L79 58L103 68L159 21M126 21H159V49"/>`,
  ],
  "Paper plane": [
    "Travel",
    "airplane send message",
    `<path fill="#b9e3ff" d="M14 92L184 27L133 173L85 128L59 152L55 112Z"/><path d="M55 112L184 27L73 118L85 128M73 118L59 152"/>`,
  ],
  "Speech bubble": [
    "Communication",
    "chat talk quote",
    `<path fill="#ffd7b8" d="M85 151Q16 147 16 94Q16 34 103 34Q185 34 185 94Q185 141 125 149L55 183Z"/><path d="M53 93h4M98 93h4M143 93h4" stroke-width="14"/>`,
  ],
};
for (const [name, [category, tags, body]] of Object.entries(drawings))
  add(
    "ink" + name,
    name,
    category,
    "Sketch",
    tags,
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" fill="none" stroke="#192743" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">' +
      body +
      "</svg>",
  );
const icons = require("./node_modules/@tabler/icons/icons.json");
const emoji =
  require("./node_modules/@iconify-json/fluent-emoji-flat/icons.json").icons;
const categories =
  require("./node_modules/@iconify-json/fluent-emoji-flat/metadata.json").categories;
for (const [category, names] of Object.entries(categories))
  for (const name of names) {
    const item = emoji[name];
    if (!item || /-(medium|light|dark)(-light|-dark)?$/.test(name)) continue;
    add(
      "f-" + name,
      name,
      category,
      "Colour",
      name.includes("india") ? "indian culture" : "",
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
        item.body +
        "</svg>",
    );
  }
for (const [name, meta] of Object.entries(icons)) {
  if (!meta.styles.outline || meta.category === "Brand") continue;
  let svg = fs
    .readFileSync(
      "node_modules/@tabler/icons/icons/outline/" + name + ".svg",
      "utf8",
    )
    .replace(/<path stroke="none"[^>]*>/g, "")
    .replaceAll("currentColor", "#192743")
    .replace('stroke-width="2"', 'stroke-width="1.45"');
  add("t-" + name, name, meta.category, "Outline", meta.tags.join(" "), svg);
}
require("./collections.cjs")(add);
db.exec("commit;vacuum");
console.log(
  db.prepare("select style,count(*) as total from art group by style").all(),
);
db.close();
closed = true;
fs.renameSync(temp,"dist/library.db");
} finally {
  if (!closed) {
    try { db.close(); } catch {}
    fs.rmSync(temp, { force: true });
  }
}
