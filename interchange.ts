import { checkValue } from "./fidelity";
import { strToU8, strFromU8, unzipSync } from "fflate";
import { create, uid, clamp, home, label, loadImage, schedule } from "./engine";
import { audible, wav, decode, read } from "./audio";

// Independent adapter for the version 1 edit.json format.
export async function omegaPack(p, total, stopped) {
  let ratio = ["16:9", "9:16", "1:1", "4:5", "2.4:1"].find((x) => {
    let [a, b] = x.split(":");
    return a * p.height === b * p.width;
  });
  if (!ratio) throw Error("Use a standard aspect ratio for Omega Motion.");
  let project = {
      version: 1,
      id: uid(),
      name: p.name,
      mode: "Studio",
      ratio,
      master: 100,
      mute: [],
      tracks: ["Footage", "Overlay", "Titles", "Sound"],
      media: [],
      assets: [],
      clips: [],
    },
    media = {};
  function clip(kind, track, name, type) {
    const asset = uid();
    project.assets.push(asset);
    project.media.push({ id: asset, name, type });
    project.clips.push({
      id: uid(),
      asset,
      kind,
      track,
      len: total,
      at: 0,
      offset: 0,
      x: 0,
      y: 0,
      angle: 0,
      speed: 1,
      scale: 100,
      opacity: 100,
      volume: 100,
      brightness: 100,
      saturation: 100,
      contrast: 100,
      hue: 0,
      blur: 0,
      fade: 0,
      pan: 0,
      bass: 0,
      treble: 0,
      fit: "Fit",
      keyframes: [],
      text: "",
      font: 8,
      color: "#ffffff",
      blend: "source-over",
      transition: "None",
      mask: "None",
    });
    return asset;
  }
  clip("video", 0, p.name + ".mp4", "video/mp4");
  let index = 3;
  for (let t of audible(p)) {
    if (stopped()) return;
    if (index > 127 || total * (index - 2) * 176400 > 750000000)
      throw Error("Too many stems for a portable Omega project.");
    project.tracks[index] = t.name;
    media[clip("audio", index++, t.name + ".wav", "audio/wav")] = await wav(
      p,
      total,
      t.id,
    );
  }
  return { project, media, board: strToU8(JSON.stringify(p)) };
}
export const videos = new Map();
export function releaseVideos(activeIds = new Set()) {
  for (const [id, v] of videos) {
    if (activeIds.has(id)) continue;
    try {
      v.pause();
      v.removeAttribute("src");
      v.load();
    } catch {}
    videos.delete(id);
  }
}
export async function loadVideo(o) {
  if (!/^data:video\/[\w.+-]+;base64,/.test(o.video))
    throw Error("Invalid video");
  let v = document.createElement("video");
  v.muted = true;
  v.preload = "auto";
  await new Promise((resolve, reject) => {
    v.onloadeddata = resolve;
    v.onerror = () => reject(Error("Unsupported video codec in " + o.name));
    v.src = o.video;
  });
  videos.set(o.id, v);
  return v;
}
export async function syncVideos(items, time, exact = false) {
  const plan = schedule(items);
  await Promise.all(
    items.map(async (o, i) => {
      if (!o.video) return;
      let v = videos.get(o.id);
      if (!v || !Number.isFinite(v.duration) || v.duration <= 0) return;
      let target = clamp(
        ((time ?? plan[i].draw) - plan[i].draw) * (o.rate || 1) +
          (o.offset || 0),
        0,
        Math.max(0, v.duration - 0.001),
      );
      if (Math.abs(v.currentTime - target) < 0.0001 && !v.seeking) return;
      if (!exact && v.seeking) return;
      if (!exact) {
        v.currentTime = target;
        return;
      }
      await new Promise((ok, fail) => {
        const ac = new AbortController();
        const timer = setTimeout(() => {
          ac.abort();
          fail(Error("Video seek timeout"));
        }, 15000);
        v.addEventListener(
          "seeked",
          () => {
            clearTimeout(timer);
            ok();
          },
          { once: true, signal: ac.signal },
        );
        try {
          v.currentTime = target;
        } catch (err) {
          clearTimeout(timer);
          ac.abort();
          fail(err);
        }
      });
    }),
  );
}
export async function unpackProject(bytes, base, preferEdit) {
  let size = 0;
  const z = unzipSync(bytes, {
    filter: (e) => {
      if ((size += e.originalSize) > 1024 ** 3)
        throw Error("Project exceeds 1 GB");
      return true;
    },
  });
  if (
    Object.hasOwn(z, "board.crc32") &&
    (!Object.hasOwn(z, "board.json") ||
      strFromU8(z["board.crc32"]) !== checkValue(z["board.json"]))
  )
    throw Error(
      "Project checksum failed. Open an earlier copy from Recovery history.",
    );
  if (Object.hasOwn(z, "board.json") && (!preferEdit || !Object.hasOwn(z, "edit.json")))
    return JSON.parse(strFromU8(z["board.json"]));
  if (!Object.hasOwn(z, "edit.json")) throw Error("Missing project manifest");
  let edit = JSON.parse(strFromU8(z["edit.json"]));
  if (
    edit.version !== 1 ||
    !Array.isArray(edit.clips) ||
    !Array.isArray(edit.media) ||
    edit.clips.length > 10000 ||
    typeof edit.ratio !== "string"
  )
    throw Error("Unsupported Omega project");
  const [a, b] = edit.ratio.split(":").map(Number);
  if (!(a > 0 && b > 0 && Number.isFinite(a) && Number.isFinite(b)))
    throw Error("Invalid Omega aspect ratio");
  const width = (1080 * a) / b,
    height = 1080;
  let result = {
    ...base,
    name: edit.name,
    width: Math.round(width / 2) * 2,
    height,
    items: [],
    sounds: [],
  };
  const issues = new Set();
  const mediaById = new Map(edit.media.map((x) => [x.id, x]));
  const srcCache = new Map();
  for (let c of edit.clips) {
    if (edit.mute?.includes(c.track)) continue;
    if (!(c.len > 0 && c.at >= 0 && Number.isFinite(c.len + c.at)))
      throw Error("Invalid clip timing");
    const offset = Number.isFinite(c.offset) ? Math.max(0, c.offset) : 0;
    let m = mediaById.get(c.asset),
      src;
    if (
      m &&
      typeof m.id === "string" &&
      Object.hasOwn(z, m.id) &&
      typeof m.type === "string" &&
      /^(audio|image|video)\/[\w.+-]+$/.test(m.type.split(";")[0])
    ) {
      if (srcCache.has(m.id)) src = srcCache.get(m.id);
      else {
        src = await read(new Blob([z[m.id]], { type: m.type.split(";")[0] }));
        srcCache.set(m.id, src);
      }
    }
    if (c.kind === "scene") {
      issues.add("Generated backgrounds omitted");
      continue;
    }
    if (c.kind === "audio" || c.kind === "video") {
      try {
        if (!src) throw Error("Missing media");
        let data = await decode(src),
          length = Math.min(data.duration - offset, c.len);
        if (length > 0)
          result.sounds.push({
            id: uid(),
            name: m.name,
            role: "Effects",
            src,
            volume: clamp(
              ((c.volume ?? 100) * (edit.master ?? 100)) / 10000,
              0,
              2,
            ),
            pan: clamp((c.pan || 0) / 100, -1, 1),
            trim: offset,
            length,
            start: c.at,
            fade: 0,
          });
        if (c.speed !== 1) issues.add("Audio uses original speed");
      } catch {
        if (c.kind === "audio") issues.add("Unsupported audio skipped");
      }
      if (c.kind === "audio") continue;
    }
    const o = create(m?.name || (typeof c.text === "string" ? c.text : "") || "Layer", {
      lane: c.track,
      at: c.at,
      transition: 0,
      pause: 0,
      duration: c.len,
      hideAfter: true,
      effect: "Instant",
    });
    let w = width,
      h = height;
    if (c.kind === "text") {
      const text = typeof c.text === "string" ? c.text : "";
      const data = label(text, "Arial");
      h =
        (c.font || 8) *
        Math.min(width, height) *
        0.0145 *
        text.split("\n").length;
      w = h * data.ratio;
      Object.assign(o, { font: "Arial", text, color: c.color });
    } else {
      let iw, ih;
      if (c.kind === "video") {
        if (!src) {
          issues.add("Missing video skipped");
          continue;
        }
        Object.assign(o, { video: src, rate: c.speed, offset });
        let v = await loadVideo(o);
        iw = v.videoWidth;
        ih = v.videoHeight;
      } else if (c.kind === "image") {
        if (!m || !Object.hasOwn(z, m.id)) {
          issues.add("Missing image skipped");
          continue;
        }
        if (m.type === "image/svg+xml") {
          let svg = strFromU8(z[m.id]);
          let doc = new DOMParser().parseFromString(svg, "image/svg+xml");
          if (
            doc.querySelector("parsererror") ||
            doc.documentElement.localName !== "svg"
          ) {
            issues.add("Invalid SVG skipped");
            continue;
          }
          o.svg = svg;
          let g = doc.documentElement.viewBox?.baseVal;
          iw = g?.width || parseFloat(doc.documentElement.getAttribute("width")) || 1;
          ih = g?.height || parseFloat(doc.documentElement.getAttribute("height")) || 1;
        } else {
          if (!src) {
            issues.add("Missing image skipped");
            continue;
          }
          let im = await loadImage(src);
          iw = im.width;
          ih = im.height;
          o.image = src;
        }
      } else {
        issues.add("Unknown layer skipped");
        continue;
      }
      if (!(iw > 0 && ih > 0 && Number.isFinite(iw) && Number.isFinite(ih))) {
        issues.add("Invalid media dimensions skipped");
        continue;
      }
      let k = (c.fit === "Fill" ? Math.max : Math.min)(width / iw, height / ih);
      w = iw * k;
      h = ih * k;
    }
    function transform(k) {
      return {
        x: (width * k.x) / 100,
        y: (height * k.y) / 100,
        w: (w * k.scale) / 100,
        h: (h * k.scale) / 100,
        angle: k.angle,
        opacity: k.opacity,
      };
    }
    if (["Oval", "Diamond"].includes(c.mask)) o.mask = c.mask;
    if (Number.isFinite(c.fade) && c.fade > 0)
      o.fadeOut = Math.min(c.len, c.fade);
    let keys = (c.keyframes || [])
      .map((k) => ({ ...c, ...k }))
      .sort((a, b) => a.time - b.time);
    Object.assign(o, transform(keys[0]?.time === 0 ? keys[0] : c));
    o.motion = keys
      .filter((k) => k.time > 0)
      .map((k) => ({ f: Math.min(1, k.time / c.len), pose: transform(k) }));
    result.items.push(o);
  }
  if (!result.items.length && !result.sounds.length)
    throw Error("No compatible clips");
  alert(
    [
      "Imported basic Omega clips. Advanced effects, speed ramps, other masks and grading are not transferred.",
      ...issues,
    ].join("\n"),
  );
  return result;
}

// Read only slide text. Do not follow relationships, execute macros or fetch media.
export async function presentationText(file) {
  if (file.size > 64 * 1024 * 1024)
    throw Error("Use a presentation under 64 MB");
  let bytes = 0;
  const slides = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter(f) {
      if (
        /\.docx$/i.test(file.name)
          ? f.name !== "word/document.xml"
          : !/^ppt\/slides\/slide[0-9]+\.xml$/.test(f.name)
      )
        return false;
      bytes += f.originalSize;
      if (bytes > 12 * 1024 * 1024) throw Error("Too many slide elements");
      return true;
    },
  });
  const lines = Object.keys(slides)
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .flatMap((name) => {
      const xml = strFromU8(slides[name]);
      if (/<!DOCTYPE|<!ENTITY/i.test(xml))
        throw Error("Unsupported slide data");
      const doc = new DOMParser().parseFromString(xml, "application/xml");
      return [...doc.getElementsByTagNameNS("*", "p")]
        .map((p) =>
          [...p.getElementsByTagNameNS("*", "t")]
            .map((t) => t.textContent)
            .join("")
            .trim(),
        )
        .filter(Boolean);
    });
  if (!lines.length) throw Error("No readable document text");
  return lines.join("\n");
}
