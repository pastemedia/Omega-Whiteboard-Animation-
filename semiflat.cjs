const { readFileSync } = require("node:fs");
const { unzipSync, strFromU8 } = require("fflate");
// Original stroke lettering for the 11 labels. No font or network dependency.
const strokes = {
  A: "M0 0L4 -11L8 0M2 -4H6",
  a: "M1 -6Q7 -9 7 -4V0M7 -4Q0 -5 1 -1Q3 1 7 -2",
  B: "M1 0V-11H4C9 -11 8 -6 4 -6H1M4 -6C9 -6 9 0 4 0H1",
  C: "M8 -10C-2 -16 -2 5 8 -1",
  I: "M1 -11H7M4 -11V0M1 0H7",
  Z: "M0 -11H8L0 0H8",
  z: "M1 -7H7L1 0H7",
  1: "M1 -8L4 -11V0M1 0H7",
  2: "M0 -8C2 -15 12 -10 5 -5L0 0H8",
  "+": "M0 -5H8M4 -9V-1",
  "°": "M4 -11A2 2 0 1 0 4 -7A2 2 0 1 0 4 -11",
  文: "M3 -12L5 -10M-2 -9H10M1 -8Q3 -2 10 0M7 -8Q5 -2 -2 0",
};
function outline(svg) {
  return svg.replace(/<text ([^>]+)>([^<]+)<\/text>/g, (_, attrs, label) => {
    const attr = (k) =>
      attrs.match(new RegExp("(?:^| )" + k + '="([^"]+)"'))?.[1];
    const fontSize = Number(attr("font-size"));
    const scale = (Number.isFinite(fontSize) ? fontSize : 15) / 15;
    const xVal = Number(attr("x"));
    const yVal = Number(attr("y"));
    const chars = [...label];
    const start =
      (Number.isFinite(xVal) ? xVal : 0) -
      (attr("text-anchor") === "middle"
        ? ((chars.length * 10 - 2) * scale) / 2
        : 0);
    return chars
      .map((ch, i) => {
        if (!Object.hasOwn(strokes, ch)) throw Error("Unknown scene label");
        return (
          '<path transform="translate(' +
          (start + i * scale * 10) +
          " " +
          (Number.isFinite(yVal) ? yVal : 0) +
          ") scale(" +
          scale +
          ')" fill="none" stroke="' +
          attr("fill") +
          '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="' +
          strokes[ch] +
          '"/>'
        );
      })
      .join("");
  });
}
module.exports = function scenes(add, original = false) {
  const files = unzipSync(readFileSync(__dirname + "/assets/semiflat.zip"));
  const { items } = JSON.parse(strFromU8(files["manifest.json"]));
  for (const { id, title, category, palette, path } of items) {
    if (!Object.hasOwn(files, path)) throw Error("Missing scene asset: " + path);
    const svg = strFromU8(files[path]);
    add(
      "semiflat-" + String(id).padStart(3, "0"),
      title,
      original ? "Semi-flat - " + category : "Scenes",
      "Colour",
      "semiflat semi flat scene " + category + " " + palette,
      original ? svg : outline(svg),
    );
  }
};
