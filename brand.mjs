import fs from "node:fs";
import { Resvg } from "@resvg/resvg-js";
import ico from "png-to-ico";
import { NtExecutable, NtExecutableResource, Resource, Data } from "resedit";
const { version, author, publisher } = JSON.parse(
  fs.readFileSync("package.json"),
);
const mark = fs.readFileSync("assets/mark.svg", "utf8");
const render = (width) =>
  new Resvg(mark, { fitTo: { mode: "width", value: width } }).render();
fs.mkdirSync("build", { recursive: true });
fs.writeFileSync("dist/mark.png", render(256).asPng());
const icon = await ico(
  [16, 24, 32, 48, 64, 128, 256].map((w) => render(w).asPng()),
);
fs.writeFileSync("build/InkTrail.ico", icon);
const w = 164,
  h = 314,
  bmp = Buffer.alloc(54 + w * h * 3);
bmp.write("BM");
for (const [pos, val] of [
  [2, bmp.length],
  [10, 54],
  [14, 40],
  [18, w],
  [22, h],
  [26, 1 + (24 << 16)],
])
  bmp.writeUInt32LE(val, pos);
const pixels = render(108).pixels;
for (let y = 0; y < h; y++)
  for (let x = 0; x < w; x++) {
    const i = ((y - 84) * 108 + x - 28) * 4;
    const a =
      x >= 28 && x < 136 && y >= 84 && y < 192 ? pixels[i + 3] / 255 : 0;
    const color =
      y > 274 + 15 * Math.sin(x / 33) ? [84, 223, 193] : [19, 27, 45];
    for (let c = 0; c < 3; c++)
      bmp[54 + ((h - 1 - y) * w + x) * 3 + 2 - c] = Math.round(
        color[c] * (1 - a) + (a ? pixels[i + c] * a : 0),
      );
  }
fs.writeFileSync("build/wizard.bmp", bmp);
const file = "build/InkTrail/InkTrail.exe";
const exe = NtExecutable.from(fs.readFileSync(file), { ignoreCert: true });
const res = NtExecutableResource.from(exe);
Resource.IconGroupEntry.replaceIconsForResource(
  res.entries,
  1,
  1033,
  Data.IconFile.from(icon).icons.map((i) => i.data),
);
const [info] = Resource.VersionInfo.fromEntries(res.entries);
info.setProductVersion(version);
info.setFileVersion(version);
info.setStringValues(
  { lang: 1033, codepage: 1200 },
  {
    ProductName: "InkTrail Studio Professional",
    CompanyName: publisher,
    FileDescription: "InkTrail Studio Professional",
    InternalName: "InkTrail",
    OriginalFilename: "InkTrail.exe",
    LegalCopyright: "Copyright " + publisher,
    Comments: "Author: " + author,
    Author: author,
  },
);
info.outputToResourceEntries(res.entries);
res.outputResource(exe);
fs.writeFileSync(file, Buffer.from(exe.generate()));
