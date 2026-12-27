const fs = require("fs");
const art = [];
require("./sketchbook.cjs")((id, name, category, style, tags, svg) =>
  art.push({ id, name, category, svg }),
);
require("./collections.cjs")((id,name,category,style,tags,svg)=>art.push({id,name,category,svg}));
require("./originals.cjs")((id,name,category,style,tags,svg)=>art.push({id,name,category,svg}));
require("./semiflat.cjs")((id,name,category,style,tags,svg)=>art.push({id,name,category,svg}),true);
require("./characters.cjs")((id,name,category,style,tags,svg)=>art.push({id,name,category,svg}));
require("./valley.cjs")((id,name,category,style,tags,svg)=>art.push({id,name,category,svg}));
fs.mkdirSync("build/Sketchbook", { recursive: true });
for (let a of art) {
  let dir = "build/Sketchbook/" + a.category;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(dir + "/" + a.name.replace(" · ", " - ") + ".svg", a.svg);
}
function page(name, items, columns, w, h) {
  let inner = items
    .map(
      (a, i) =>
        `<g transform="translate(${(i % columns) * w} ${Math.floor(i / columns) * h})">${a.svg.replace("<svg ", `<svg width="${w}" height="${h}" `)}</g>`,
    )
    .join("");
  fs.writeFileSync(
    "build/" + name + ".svg",
    `<svg xmlns="http://www.w3.org/2000/svg" width="${columns * w}" height="${Math.ceil(items.length / columns) * h}"><rect width="100%" height="100%" fill="white"/>${inner}</svg>`,
  );
}
page("Scenes", art.slice(0, 12), 3, 380, 215);
page(
  "Characters",
  Array.from({ length: 22 }, (_, i) => art[12 + 8 * i + (i % 8)]).concat(
    art.slice(-80).filter((_, i) => i % 9 === 0),
  ),
  8,
  150,
  178,
);
