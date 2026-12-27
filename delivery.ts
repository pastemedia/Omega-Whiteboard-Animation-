import { zipSync, strToU8 } from "fflate";
import { schedule } from "./motion";

async function loadSlides() {
  if (!window.PptxGenJS)
    await new Promise((ok, fail) => {
      const js = document.createElement("script");
      js.src = "./slides.js";
      js.onload = ok;
      js.onerror = () =>
        fail(Error("Reinstall InkTrail to restore the slide exporter."));
      document.head.append(js);
    });
  return new window.PptxGenJS();
}
export async function slides(p, plan, frame, stamp) {
  const deck = await loadSlides();
  deck.layout = "LAYOUT_WIDE";
  deck.author = "InkTrail Studio";
  deck.title = p.name;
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
