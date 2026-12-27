import { zipSync, strToU8 } from "fflate";
import { schedule } from "./motion";

let loadingSlides = null;
async function loadSlides() {
  if (!window.PptxGenJS) {
    if (!loadingSlides) {
      loadingSlides = new Promise((ok, fail) => {
        const js = document.createElement("script");
        js.src = "./slides.js";
        js.onload = ok;
        js.onerror = () => {
          js.remove();
          loadingSlides = null;
          fail(Error("Reinstall InkTrail to restore the slide exporter."));
        };
        document.head.append(js);
      });
    }
    await loadingSlides;
  }
  return new window.PptxGenJS();
}
export async function slides(p, plan, frame, stamp) {
  const deck = await loadSlides();
  deck.layout = "LAYOUT_WIDE";
  deck.author = "InkTrail Studio";
  deck.title = p.name;
  const shots = sceneList(p, plan);
  for (const [i, s] of shots.entries()) {
    const canvas = await frame(
      Math.max(s.start, s.end - 1 / p.fps),
      i,
      shots.length,
    );
    if (!canvas) return null;
    const slide = deck.addSlide();
    slide.background = { color: "F3F7F6" };
    const scale = Math.min(12.4 / canvas.width, 5.65 / canvas.height),
      w = scale * canvas.width,
      h = scale * canvas.height;
    slide.addText(p.name, {
      x: 0.45,
      y: 0.14,
      w: 9,
      h: 0.4,
      fontSize: 15,
      bold: true,
      color: "126E69",
      fit: "shrink",
    });
    slide.addText([i + 1, stamp(s.start), stamp(s.end)].join("    "), {
      x: 9,
      y: 0.14,
      w: 3.9,
      h: 0.4,
      align: "right",
      fontSize: 12,
      color: "284357",
    });
    slide.addImage({
      data: canvas.toDataURL("image/png"),
      x: (13.333 - w) / 2,
      y: 0.72 + (5.65 - h) / 2,
      w,
      h,
    });
    const description =
      s.words.join(" ").replace(/\s+/g, " ") || s.scene || s.name;
    slide.addText(String(description), {
      x: 0.5,
      y: 6.49,
      w: 12.33,
      h: 0.77,
      fontSize: 21,
      align: "center",
      color: "192743",
      fit: "shrink",
    });
    slide.addNotes(
      (p.captions || [])
        .filter((c) => c.start < s.end && c.end > s.start)
        .map((c) => c.text)
        .join(" ") || String(description),
    );
  }
  return new Uint8Array(await deck.write({ outputType: "arraybuffer" }));
}

// Editable illustration sources in timeline order, with placement and timing for interchange.
export function vectors(p) {
  const plan = schedule(p.items),
    files = {},
    layers = [];
  p.items.forEach((o, i) => {
    if (!o.svg) return;
    const file = String(i + 1).padStart(5, "0") + ".svg";
    files[file] = strToU8(o.svg);
    const {
      id,
      name,
      x,
      y,
      w,
      h,
      angle,
      flip,
      flipY,
      color,
      fill,
      opacity,
      keys,
      cam,
      motion,
      scene,
    } = o;
    layers.push({
      credit: o.credit,
      file,
      id,
      name,
      x,
      y,
      w,
      h,
      angle,
      flip,
      flipY,
      color,
      fill,
      opacity,
      keys,
      cam,
      motion,
      scene,
      ...plan[i],
    });
  });
  if (!layers.length) throw Error("No vector drawings in this board.");
  files["timeline.json"] = strToU8(
    JSON.stringify(
      {
        width: p.width,
        height: p.height,
        fps: p.fps,
        layers,
        cameraCues: p.cameraCues,
      },
      null,
      2,
    ),
  );
  return zipSync(files, { level: 3 });
}

function sceneList(p, plan) {
  const shots = [];
  plan.forEach((s, i) => {
    if (s.lane) return;
    const item = p.items[i],
      last = shots.at(-1);
    if (item.scene && last?.scene === item.scene) {
      last.end = Math.max(s.end, last.end);
      if (item.text) last.words.push(item.text);
    } else
      shots.push({
        ...s,
        scene: item.scene,
        name: item.name,
        words: item.text ? [item.text] : [],
      });
  });
  if (!shots.length) throw Error("Add a drawing to the base lane.");
  return shots;
}

// Script-free review copy. The only embedded media are locally rendered frames.
export async function webBook(p, plan, frame, stamp) {
  const esc = (v) =>
    String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  const shots = sceneList(p, plan);
  const parts = [
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(p.name)}</title>
<style>body{margin:0 auto;padding:4vw;max-width:940px;font:18px/1.5 system-ui;color:#172b3f;background:#eef4f6}article{background:white;border-radius:16px;padding:3%;margin:3em 0;break-inside:avoid}img{display:block;max-width:100%;max-height:65vh;margin:auto}a{color:#086b63;display:inline-block;padding:.4em}small{letter-spacing:.06em;color:#526579}p{white-space:pre-wrap}nav{display:flex;justify-content:space-between}@media print{a{display:none}article{break-after:page}}</style>
<body id="index"><small>INKTRAIL STUDIO / STORYBOARD</small><h1 dir="auto">${esc(p.name)}</h1>`,
  ];
  shots.forEach((s, i) =>
    parts.push(`<a href="#s${i}">${i + 1}. ${esc(s.scene || s.name)}</a>`),
  );
  for (const [i, s] of shots.entries()) {
    const c = await frame(
      Math.max(s.start, s.end - 1 / p.fps),
      i,
      shots.length,
    );
    if (!c) return null;
    const notes = (p.captions || [])
      .filter((v) => v.start < s.end && v.end > s.start)
      .map((v) => v.text)
      .join("\n");
    parts.push(
      `<article id="s${i}"><small>${i + 1} / ${shots.length} · ${esc(stamp(s.start))} – ${esc(stamp(s.end))}</small><h2 dir="auto">${esc(s.scene || s.name)}</h2><img loading="lazy" alt="Shot ${i + 1}" src="${c.toDataURL("image/png")}"><p dir="auto">${esc(s.words.join("\n"))}</p><p dir="auto">${esc(notes)}</p><nav><a href="#index">Contents</a>${i ? '<a href="#s' + (i - 1) + '">Previous</a>' : ""}${i + 1 < shots.length ? '<a href="#s' + (i + 1) + '">Next</a>' : ""}</nav></article>`,
    );
  }
  return strToU8(parts.join("") + "</body></html>");
}

import { timeline } from "./timeline";
export async function editorial(p, plan, frame, seconds, renderSound) {
  const shots = sceneList(p, plan),
    files = {};
  let bytes = 0;
  for (const [i, s] of shots.entries()) {
    const c = await frame(
      Math.max(s.start, s.end - 1 / p.fps),
      i,
      shots.length,
    );
    if (!c) return null;
    s.file = "shot-" + String(i + 1).padStart(4, "0") + ".png";
    const blob = await new Promise((resolve) => c.toBlob(resolve, "image/png"));
    if (!blob) throw Error("Could not encode storyboard image");
    bytes += blob.size;
    if (bytes > 256 * 1024 ** 2)
      throw Error(
        "Divide the storyboard into shorter projects before OTIO export.",
      );
    files[s.file] = new Uint8Array(await blob.arrayBuffer());
  }
  const sound = await renderSound();
  if (sound) {
    if (bytes + sound.length > 256 * 1024 ** 2)
      throw Error(
        "Divide the storyboard into shorter projects before OTIO export.",
      );
    files["mix.wav"] = sound;
  }
  files["story.otio"] = strToU8(
    JSON.stringify(timeline(p, shots, seconds, !!sound)),
  );
  return zipSync(files, { level: 0 });
}
