import { videos } from "./interchange";
import { rig } from "./sketchbook.cjs";
import { audible, buffers } from "./audio";
import { handVisible } from "./pace";
import { drawHand } from "./hands";
import * as T from "three";
import svgpath from "svgpath";
import { toPath } from "svg-points";
import sans from "./assets/HersheySans1.svg";
import script from "./assets/HersheyScript1.svg";

export const uid = () => crypto.randomUUID(),
  clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  ink = "#192743";
export const home = { x: 0, y: 0, zoom: 100, roll: 0, pitch: 0, yaw: 0 };
export function create(name, data = {}, cam = home) {
  return {
    id: uid(),
    name,
    x: cam.x,
    y: cam.y,
    w: 240,
    h: 240,
    angle: 0,
    flip: false,
    flipY: false,
    color: "",
    fill: "",
    weight: 1,
    reverse: false,
    backwards: false,
    effect: "Draw",
    duration: 2,
    pause: 0.5,
    transition: 0.6,
    easing: "Smooth",
    cam: { ...cam },
    keys: [],
    ...data,
  };
}
import { schedule, animated, ease } from "./motion";
export { schedule, cameraAt } from "./motion";
const parser = new DOMParser(),
  fonts = {};
for (const [name, font] of Object.entries({
  "Pen Sans": sans,
  "Pen Script": script,
})) {
  fonts[name] = new Map(
    [
      ...parser
        .parseFromString(font, "image/svg+xml")
        .querySelectorAll("glyph"),
    ].map((g) => [g.getAttribute("unicode"), g]),
  );
}
const esc = (s) =>
  s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
let measureCtx = null;
export function label(text, font) {
  let glyphs = fonts[font],
    lines = text.split("\n"),
    width = 1,
    body = "";
  if (glyphs && [...text.replaceAll("\n", "")].every((c) => glyphs.has(c))) {
    lines.forEach((line, i) => {
      let x = 0;
      for (let c of line) {
        let g = glyphs.get(c),
          d = g.getAttribute("d");
        if (d)
          body +=
            '<path d="' +
            svgpath(d)
              .scale(1, -1)
              .translate(x, 850 + i * 1150)
              .toString() +
            '"/>';
        x += Number(g.getAttribute("horiz-adv-x")) || 500;
      }
      width = Math.max(width, x + 300);
    });
    let height = lines.length * 1150;
    return {
      svg:
        '<svg viewBox="0 0 ' +
        width +
        " " +
        height +
        '" fill="none" stroke="' +
        ink +
        '" stroke-width="48">' +
        body +
        "</svg>",
      ratio: width / height,
    };
  }
  const ctx = (measureCtx ??= document.createElement("canvas").getContext("2d"));
  ctx.font = '100px "' + font + '"';
  return {
    svg: "",
    ratio:
      (Math.max(...lines.map((l) => ctx.measureText(l).width), 10) + 40) /
      (lines.length * 145),
  };
}
function matrix(raw) {
  let m = new DOMMatrix();
  for (let [, op, s] of raw.matchAll(
    /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g,
  )) {
    let [a, b, c, ...rest] = s.trim().split(/[ ,]+/).map(Number);
    if (op === "matrix") m = m.multiply(new DOMMatrix([a, b, c, ...rest]));
    else if (op === "rotate")
      m = m
        .translate(b || 0, c || 0)
        .rotate(a)
        .translate(-b || 0, -c || 0);
    else if (op === "scale") m = m.scale(a, b ?? a);
    else if (op === "translate") m = m.translate(a, b || 0);
    else m = m[op](a);
  }
  return m;
}
// Build inert geometry only. Never attach imported markup to the document.
export function parse(svg, onPath = null) {
  if (svg.length > 4000000 || /<!DOCTYPE|<!ENTITY/i.test(svg))
    throw Error("Unsupported SVG document");
  const doc = parser.parseFromString(svg, "image/svg+xml"),
    root = doc.documentElement;
  if (root.localName !== "svg") throw Error("Invalid SVG");
  const [x, y, w, h] = root.hasAttribute("viewBox")
    ? root
        .getAttribute("viewBox")
        .trim()
        .split(/[ ,\s]+/)
        .map(Number)
    : [
        0,
        0,
        parseFloat(root.getAttribute("width")) || 100,
        parseFloat(root.getAttribute("height")) || 100,
      ];
  if (!(w > 0 && h > 0 && Number.isFinite(w + h + x + y)))
    throw Error("Invalid viewBox");
  let paths = [];
  function visit(el, parent, m, depth) {
    if (depth > 40 || paths.length > 5000) throw Error("SVG too complex");
    let p = { ...parent },
      tag = el.localName;
    if (
      ["defs", "clipPath", "mask", "style", "script", "foreignObject"].includes(
        tag,
      )
    )
      return;
    if (tag === "g" || el.hasAttribute("data-layer"))
      p.layer = (el.getAttribute("data-layer") || el.getAttribute("inkscape:label") || el.id || p.layer || "").slice(0, 128);
    const layerName = (
      el.getAttribute("data-joint") ||
      el.getAttribute("inkscape:label") ||
      el.id ||
      ""
    ).replace(/[-_ ]/g, "");
    if (/^(fixed|head|(left|right)(shoulder|elbow|hip|knee))$/i.test(layerName))
      p.jointName = layerName.toLowerCase();
    for (const a of el.attributes) p[a.name] = a.value;
    for (const s of (el.getAttribute("style") || "").split(";")) {
      let [k, v] = s.split(":");
      if (v) p[k.trim()] = v.trim();
    }
    if (p.display === "none" || p.visibility === "hidden") return;
    m = m.multiply(matrix(el.getAttribute("transform") || ""));
    let d = "";
    if (tag === "path") d = el.getAttribute("d");
    if (
      ["line", "circle", "ellipse", "rect", "polygon", "polyline"].includes(tag)
    ) {
      let shape = { type: tag };
      for (let a of el.attributes)
        shape[a.name] = a.name === "points" ? a.value : parseFloat(a.value);
      if (tag === "rect") {
        shape.x ??= 0;
        shape.y ??= 0;
      }
      d = toPath(shape);
    }
    if (d && (p.stroke !== "none" || p.fill !== "none")) {
      let path = svgpath(d)
        .abs()
        .unarc()
        .matrix([m.a, m.b, m.c, m.d, m.e, m.f])
        .translate(-x, -y)
        .toString();
      if (path) {
        let node = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "path",
        );
        node.setAttribute("d", path);
        let len = node.getTotalLength();
        if (len > 0 && typeof onPath === "function") onPath(el);
        if (len > 0)
          paths.push({
            layer: p.layer || "",
            jointName: p.jointName,
            d: path,
            node,
            len,
            line: new Path2D(path),
            fixed: el.getAttribute("data-fixed") === "1",
            speed: clamp(Number(el.getAttribute("data-speed")) || 1, 0.1, 10),
            backwards: el.getAttribute("data-reverse") === "1",
            stroke: p.stroke === "currentColor" ? ink : p.stroke,
            fill: p.fill === "currentColor" ? ink : p.fill,
            width: (parseFloat(p["stroke-width"]) || 1) * Math.hypot(m.a, m.b),
            opacity: clamp(parseFloat(p.opacity ?? "1") || 0,0,1),
            fillAlpha: clamp(parseFloat(p["fill-opacity"] ?? "1") || 0,0,1),
            dash: /^\d+(?:[ ,]+\d+){1,15}$/.test(p["stroke-dasharray"]||"")
              ? p["stroke-dasharray"].split(/[ ,]+/).map(n=>Number(n)*Math.hypot(m.a,m.b)).filter(n=>n>0 && Number.isFinite(n)) : [],
            rule: p["fill-rule"] === "evenodd" ? "evenodd" : "nonzero",
          });
      }
    }
    if (["svg", "g", "a"].includes(tag))
      for (let child of el.children) visit(child, p, m, depth + 1);
  }
  visit(root, { stroke: "none", fill: ink }, new DOMMatrix(), 0);
  if (!paths.length)
    throw Error(
      "SVG needs visible vector paths. Convert text and symbols to paths first.",
    );
  return { w, h, paths };
}
export function split(o) {
  let { w, h, paths } = parse(o.svg);
  return paths.map((p, i) => {
    // Detached paths have no layout. Measure using sampled geometry.
    let xs = [],
      ys = [];
    for (let k = 0; k <= 128; k++) {
      let a = p.node.getPointAtLength((p.len * k) / 128);
      xs.push(a.x);
      ys.push(a.y);
    }
    let l = Math.min(...xs) - p.width,
      t = Math.min(...ys) - p.width,
      r = Math.max(...xs) + p.width,
      u = Math.max(...ys) + p.width;
    let dx = ((l + r) / 2 / w - 0.5) * o.w * (o.flip ? -1 : 1),
      dy = ((t + u) / 2 / h - 0.5) * o.h * (o.flipY ? -1 : 1),
      a = (o.angle * Math.PI) / 180;
    return {
      ...o,
      id: uid(),
      name: o.name + " " + (i + 1),
      x: o.x + dx * Math.cos(a) - dy * Math.sin(a),
      y: o.y + dy * Math.cos(a) + dx * Math.sin(a),
      w: ((r - l) / w) * o.w,
      h: ((u - t) / h) * o.h,
      duration: Math.max(0.1, o.duration / paths.length),
      pause: 0,
      transition: 0,
      keys: [],
      svg:
        '<svg viewBox="' +
        [l, t, r - l, u - t].join(" ") +
        '"><path stroke="' +
        esc(p.stroke) +
        '" fill="' +
        esc(p.fill) +
        '" stroke-width="' +
        p.width +
        '" d="' +
        p.d +
        '"/></svg>',
    };
  });
}
export const images = new Map();
export function pruneImages(activeSrcs = new Set()) {
  for (const key of images.keys()) if (!activeSrcs.has(key)) images.delete(key);
}
const arrayKeys = new WeakMap();
function arrayKey(a) {
  if (!a) return "";
  let s = arrayKeys.get(a);
  if (s == null) {
    s = JSON.stringify(a);
    arrayKeys.set(a, s);
  }
  return s;
}
export async function loadImage(src) {
  if (!/^data:image\/(png|jpeg|webp|gif);base64,/.test(src))
    throw Error("Unsupported image");
  let im = new Image();
  im.src = src;
  await im.decode();
  images.set(src, im);
  return im;
}
// Invert a cumulative time map so tight turns cost more time than straight runs.
function paced(path, u, reverse) {
  if (u >= 1 || u <= 0) return u;
  if (!path.clock) {
    const a = [0];
    let prev, angle;
    for (let i = 0; i <= 64; i++) {
      const p = path.node.getPointAtLength((path.len * i) / 64);
      if (prev) {
        const d = Math.atan2(p.y - prev.y, p.x - prev.x);
        const turn = angle == null ? 0 : 1 - Math.cos(d - angle);
        a.push(a[i - 1] + 1 + Math.min(4, turn * 6));
        angle = d;
      }
      prev = p;
    }
    path.clock = a;
  }
  const a = path.clock,
    target = (reverse ? 1 - u : u) * a[64];
  let j = 1;
  while (j < 64 && a[j] < target) j++;
  const pos = (j - 1 + (target - a[j - 1]) / (a[j] - a[j - 1])) / 64;
  return reverse ? 1 - pos : pos;
}
function paint(c, o, geom, f) {
  if (o.route?.length > 1 && f < 1) {
    paint(c, o, geom, 1);
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "destination-in";
    ctx.globalAlpha = 1;
    ctx.lineWidth = (o.brush || 0.18) * Math.min(c.width, c.height);
    ctx.setLineDash([]);
    ctx.beginPath();
    const steps = f * (o.route.length - 1),
      i = Math.floor(steps);
    for (let j = 0; j <= i; j++)
      ctx.lineTo(o.route[j][0] * c.width, o.route[j][1] * c.height);
    const tip = o.route[i].map(
      (v, k) => v + (o.route[i + 1][k] - v) * (steps - i),
    );
    ctx.lineTo(tip[0] * c.width, tip[1] * c.height);
    ctx.strokeStyle = "black";
    ctx.stroke();
    return tip;
  }
  const ctx = c.getContext("2d", { willReadFrequently: true }),
    W = c.width,
    H = c.height;
  ctx.reset();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (!geom) {
    ctx.save();
    if (o.lineReveal && !o.image && !o.video && typeof o.text === "string") {
      const lines = o.text.split("\n"),
        height = H / lines.length,
        size = height / 1.45;
      const active = Math.min(lines.length - 1, Math.floor(f * lines.length));
      ctx.font = size + 'px "' + o.font + '"';
      ctx.fillStyle = o.color || ink;
      let tip = [0, 0];
      for (let i = 0; i <= active; i++) {
        const line = lines[i],
          rtl =
            o.lineReveal === "Right to left" ||
            (o.lineReveal === "Auto per line" &&
              /^[\s\d\p{P}]*[\u0590-\u08ff]/u.test(line));
        const pad = 0.2 * size,
          available = W - 2 * pad;
        const width = Math.min(available, ctx.measureText(line).width);
        const fraction = clamp(f * lines.length - i, 0, 1);
        const x = rtl ? W - pad : pad,
          edge = x + (rtl ? -1 : 1) * width * fraction;
        ctx.save();
        ctx.direction = rtl ? "rtl" : "ltr";
        ctx.textAlign = "start";
        ctx.beginPath();
        ctx.rect(rtl ? edge : 0, 0, rtl ? W - edge : edge, H);
        if (fraction < 1) ctx.clip();
        ctx.fillText(line, x, i * height + 1.05 * size, available);
        ctx.restore();
        tip = [edge / W, (i + 0.6) / lines.length, rtl ? Math.PI : 0];
      }
      ctx.restore();
      return tip;
    }
    ctx.beginPath();
    ctx.rect(0, 0, W * f, H);
    ctx.clip();
    if (o.video) ctx.drawImage(videos.get(o.id), 0, 0, W, H);
    else if (o.image) ctx.drawImage(images.get(o.image), 0, 0, W, H);
    else {
      let lines = o.text.split("\n"),
        size = H / lines.length / 1.45;
      ctx.fillStyle = o.color || ink;
      ctx.font = size + 'px "' + o.font + '"';
      lines.forEach((line, i) =>
        ctx.fillText(
          line,
          0.2 * size,
          (1.05 + 1.45 * i) * size,
          W - 0.4 * size,
        ),
      );
    }
    ctx.restore();
    return [f, 0.62];
  }
  let { paths, w, h } = geom;
  ctx.scale(W / w, H / h);
  const ordered = o.reverse ? [...paths].reverse() : paths;
  const fillPass = o.outlineFirst && f < 1;
  const gap = (p, next) => {
    if (!next || o.lift === false) return 0;
    const key = String(!!o.backwards);
    if (p.jumps?.get(next)?.[key] != null) return p.jumps.get(next)[key];
    const a = p.node.getPointAtLength(
      !!o.backwards !== !!p.backwards ? 0 : p.len,
    );
    const b = next.node.getPointAtLength(
      !!o.backwards !== !!next.backwards ? next.len : 0,
    );
    const d = Math.min(Math.hypot(a.x - b.x, a.y - b.y) * 0.38, w * 0.16);
    p.jumps ??= new WeakMap();
    p.jumps.set(next, { ...p.jumps.get(next), [key]: d });
    return d;
  };
  let total = ordered.reduce(
      (s, p, i) => s + p.len / p.speed + (f < 1 ? gap(p, ordered[i + 1]) : 0),
      0,
    ),
    left = total * (fillPass ? Math.min(1, f / 0.78) : f),
    tip = [0, 0];
  for (let i = 0; i < ordered.length; i++) {
    const p = ordered[i];
    if (left <= 0) break;
    const u = Math.min(1, (left * p.speed) / p.len),
      progress = o.natural ? u * u * (3 - 2 * u) : u,
      l =
        p.len *
        (o.corner
          ? paced(p, progress, !!o.backwards !== !!p.backwards)
          : progress),
      done = l >= p.len - 0.00001;
    const rev = !!o.backwards !== !!p.backwards;
    const stepLen = p.len / p.speed;
    const nextLeft = left - stepLen;
    const inJump =
      f < 1 &&
      nextLeft > 0 &&
      i + 1 < ordered.length &&
      gap(p, ordered[i + 1]) > nextLeft;
    const needTip = f < 1 && (nextLeft <= 0 || inJump || i === ordered.length - 1);
    let point;
    if (needTip) {
      point = p.node.getPointAtLength(rev ? p.len - l : l);
      const reach = Math.min(p.len * 0.08, Math.max(1, w * 0.012));
      const tangent = p.node.getPointAtLength(
        rev ? Math.min(p.len, p.len - l + reach) : Math.max(0, l - reach),
      );
      const ahead = p.node.getPointAtLength(
        rev ? Math.max(0, p.len - l - reach) : Math.min(p.len, l + reach),
      );
      tip = [
        point.x / w,
        point.y / h,
        Math.atan2(ahead.y - tangent.y, ahead.x - tangent.x),
        0,
      ];
    }
    ctx.globalAlpha = p.opacity * (p.fillAlpha ?? 1);
    if (p.fill !== "none" && (done || o.wash) && (!fillPass || f > 0.78)) {
      if (fillPass) ctx.globalAlpha *= clamp((f - 0.78) / 0.22, 0, 1);
      ctx.fillStyle =
        o.fill ||
        (o.chalkboard && /^#f{3,6}$/i.test(p.fill) ? "#284442" : p.fill);
      ctx.save();
      if (o.wash && !done) {
        ctx.beginPath();
        ctx.rect(0, 0, w, (h * l) / p.len);
        ctx.clip();
      }
      if (o.medium === "Watercolour") ctx.globalAlpha *= 0.58;
      if (o.medium === "Crosshatch") {
        ctx.clip(p.line, p.rule);
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = w / 460;
        ctx.beginPath();
        for (let x = -h; x < w; x += Math.max(w, h) / 64) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x + h, h);
          ctx.moveTo(x, h);
          ctx.lineTo(x + h, 0);
        }
        ctx.stroke();
      } else ctx.fill(p.line, p.rule);
      ctx.restore();
    }
    if (p.stroke !== "none" || !done || fillPass) {
      ctx.globalAlpha = p.opacity;
      ctx.strokeStyle = o.color || (p.stroke === "none" ? p.fill : p.stroke);
      ctx.lineWidth = o.weight * (p.stroke === "none" ? w * 0.015 : p.width);
      ctx.setLineDash([]);
      if (o.medium === "Watercolour") {
        ctx.globalAlpha *= 0.5;
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 3;
      }
      if (o.medium === "Highlighter") {
        ctx.globalAlpha *= 0.33;
        ctx.lineWidth *= 3.8;
        ctx.lineCap = "square";
      }
      if (o.medium === "Airbrush") {
        ctx.lineWidth *= 2.2;
        ctx.shadowBlur = 12;
        ctx.shadowColor = ctx.strokeStyle;
        ctx.globalAlpha *= 0.42;
      }
      if (o.medium === "Roller") {
        ctx.lineWidth *= 5;
        ctx.lineCap = "square";
        ctx.lineJoin = "bevel";
      }
      if (o.medium === "Ballpoint") {
        ctx.lineWidth *= 0.55;
        ctx.globalAlpha *= 0.9;
      }
      if (o.medium === "Mechanical") {
        ctx.lineWidth *= 0.32;
        ctx.globalAlpha *= 0.68;
        ctx.lineCap = "butt";
      }
      if (o.medium === "Brush pen") ctx.lineWidth *= 1.5;
      if (o.medium === "Fineliner") ctx.lineWidth *= 0.45;
      const grain = {
        "Dry brush": 0.18,
        Charcoal: 0.42,
        Crayon: 0.23,
        Pastel: 0.31,
      }[o.medium];
      if (grain) {
        ctx.lineWidth *= 1.8;
        ctx.globalAlpha *= 0.7;
      }
      if (o.medium === "Ink") ctx.lineWidth *= 1.2;
      if (o.medium === "Pencil") ctx.globalAlpha *= 0.77;
      if (o.medium === "Chalk") ctx.globalAlpha *= 0.86;
      if (
        (o.dynamics ||
          o.medium === "Brush pen" ||
          grain ||
          o.penData?.length ||
          o.medium === "Calligraphy" ||
          o.pressure ||
          o.wobble ||
          ["Pencil", "Chalk", "Ink"].includes(o.medium)) &&
        p.parts.length === 1
      ) {
        const count = Math.min(
            360,
            Math.max(8, Math.ceil((p.len * 180) / Math.max(w, h))),
          ),
          width = ctx.lineWidth;
        const noise =
          (grain || 0) +
          (o.wobble || 0) / 100 +
          (o.medium === "Pencil" ? 0.22 : o.medium === "Chalk" ? 0.4 : 0);
        const pressure =
          (o.pressure || 0) / 100 + (o.medium === "Ink" ? 0.34 : 0);
        const sample = (t) => {
          // Cache regular samples only. The moving tip uses the exact current distance.
          const u = rev ? 1 - t : t,
            idx = Math.round(u * count);
          p.samples ??= [];
          const pt =
            Math.abs(idx - u * count) < 1e-7
              ? (p.samples[idx] ??= p.node.getPointAtLength(
                  (p.len * idx) / count,
                ))
              : p.node.getPointAtLength(u * p.len);
          return [
            pt.x + noise * width * 0.54 * Math.sin(t * count * 46),
            pt.y + noise * width * 0.54 * Math.cos(t * count * 73),
          ];
        };
        let a = sample(0),
          lastAngle = null;
        const alpha = ctx.globalAlpha;
        for (let j = 1; j <= Math.ceil((count * l) / p.len); j++) {
          const t = Math.min(j / count, l / p.len),
            b = sample(t);
          const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
          const turn = lastAngle == null ? 0 : 1 - Math.cos(angle - lastAngle);
          lastAngle = angle;
          const force = o.penData?.length
            ? o.penData[Math.round(t * (o.penData.length - 1))]
            : 0.5;
          const velocity =
            (p.speed *
              (o.natural ? Math.max(0.28, 1.5 * Math.sin(t * Math.PI)) : 1)) /
            (1 + turn);
          const response = o.dynamics
            ? clamp((0.65 + force) / Math.sqrt(velocity), 0.38, 1.9)
            : 1;
          ctx.globalAlpha =
            alpha *
            (o.dynamics
              ? clamp(0.38 + force * 0.65 + 0.12 * turn, 0.15, 1)
              : 1);
          ctx.lineWidth =
            width *
            response *
            (o.medium === "Brush pen"
              ? 0.17 + 1.3 * Math.sin(Math.PI * t)
              : 1) *
            (o.medium === "Calligraphy"
              ? 0.25 +
                1.65 *
                  Math.abs(Math.sin(Math.atan2(b[1] - a[1], b[0] - a[0]) - 0.7))
              : 1) *
            (o.penData?.length
              ? 0.2 + 1.6 * o.penData[Math.round(t * (o.penData.length - 1))]
              : 1) *
            (grain ? 1 + grain * Math.sin(j * 971) : 1) *
            Math.max(
              0.14,
              1 +
                pressure *
                  (0.44 * Math.sin(t * 12) - 0.52 * Math.cos(t * 6.28)),
            );
          if (o.medium === "Dry brush") {
            const base = ctx.lineWidth;
            ctx.lineWidth = base * 0.13;
            for (let r = -3; r <= 3; r++) {
              if ((j + r) % 6 === 0) continue;
              const dx = (Math.sin(angle) * base * r) / 6,
                dy = (-Math.cos(angle) * base * r) / 6;
              ctx.beginPath();
              ctx.moveTo(a[0] + dx, a[1] + dy);
              ctx.lineTo(b[0] + dx, b[1] + dy);
              ctx.stroke();
            }
          } else {
            ctx.beginPath();
            ctx.moveTo(...a);
            ctx.lineTo(...b);
            ctx.stroke();
          }
          if (grain) {
            ctx.fillStyle = ctx.strokeStyle;
            for (let k = 0; k < 6; k++) {
              const seed = j * 47 + k * 31;
              ctx.fillRect(
                b[0] + width * 0.72 * Math.sin(seed * 32),
                b[1] + width * 0.72 * Math.sin(seed * 23),
                width * 0.09,
                width * 0.09,
              );
            }
          }
          a = b;
        }
      } else if (done) {
        if (p.dash?.length) {
          ctx.setLineDash(p.dash);
          ctx.lineDashOffset = 0;
        }
        ctx.stroke(p.line);
        ctx.setLineDash([]);
      }
      else {
        // Clip each subpath separately so dashes do not restart at every pen lift.
        let remain = l;
        for (let sub of !!o.backwards !== !!p.backwards
          ? [...p.parts].reverse()
          : p.parts) {
          if (remain <= 0) break;
          let n = Math.min(sub.len, remain);
          ctx.setLineDash([n, sub.len + 1]);
          ctx.lineDashOffset =
            !!o.backwards !== !!p.backwards ? n - sub.len : 0;
          ctx.stroke(sub.line);
          remain -= n;
        }
      }
    }
    left -= p.len / p.speed;
    if (left > 0 && f < 1) {
      const next = ordered[i + 1],
        jump = gap(p, next);
      if (jump > left) {
        const dest = next.node.getPointAtLength(
          !!o.backwards !== !!next.backwards ? next.len : 0,
        );
        const ratio = left / jump,
          q = ratio * ratio * (3 - 2 * ratio),
          lift = Math.sin(Math.PI * q);
        tip = [
          (point.x + (dest.x - point.x) * q) / w,
          (point.y + (dest.y - point.y) * q) / h - 0.035 * lift,
          Math.atan2(dest.y - point.y, dest.x - point.x),
          lift,
        ];
      }
      left -= jump;
    }
  }
  return tip;
}
const v = new T.Vector3(),
  rad = Math.PI / 180;
export class Stage {
  renderer;
  scene = new T.Scene();
  cam = new T.PerspectiveCamera(45, 1, 0.1, 1e8);
  plane = new T.PlaneGeometry(1, 1);
  cache = new Map();
  orderedItems;
  lookup;
  order;
  canvas = document.createElement("canvas");
  _frustum = new T.Frustum();
  _projMatrix = new T.Matrix4();
  _sphere = new T.Sphere();
  _camOffset = new T.Vector3();
  _tipVec = new T.Vector3();

  dispose() {
    for (const e of this.cache.values()) {
      e.tex.dispose();
      e.mesh.material.dispose();
    }
    this.cache.clear();
    this.plane.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss();
      this.renderer = null;
    }
    this.canvas.remove();
  }

  project(x, y) {
    v.set(x, -y, 0).project(this.cam);
    return [(1 + v.x) / 2, (1 - v.y) / 2];
  }
  world(x, y) {
    v.set(x * 2 - 1, 1 - y * 2, 0.5)
      .unproject(this.cam)
      .sub(this.cam.position);
    v.multiplyScalar(-this.cam.position.z / v.z).add(this.cam.position);
    return [v.x, -v.y];
  }
  bounds(o) {
    let a = o.angle * rad;
    return [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([u, z]) =>
      this.project(
        o.x + (u * o.w * Math.cos(a) - z * o.h * Math.sin(a)) / 2,
        o.y + (z * o.h * Math.cos(a) + u * o.w * Math.sin(a)) / 2,
      ),
    );
  }
  render(project, cam, time, W, H) {
    let { canvas, renderer, scene, cache } = this;
    // Orthographic shots are affine. Avoid GPU upload and readback on these frames.
    const flat = !cam.pitch && !cam.yaw && !project.forcePerspective;
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    if (!flat && !renderer) {
      renderer = this.renderer = new T.WebGLRenderer({
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
      });
      renderer.setClearColor(0xffffff, 0);
      renderer.sortObjects = false;
    }
    if (
      !flat &&
      (renderer.domElement.width !== W || renderer.domElement.height !== H)
    ) {
      renderer.setSize(W, H, false);
    }
    this.cam.aspect = W / H;
    this.cam.updateProjectionMatrix();
    this.cam.rotation.set(
      cam.pitch * rad,
      cam.yaw * rad,
      cam.roll * rad,
      "YXZ",
    );
    this.cam.position
      .set(0, 0, 54000 / Math.tan(Math.PI / 8) / cam.zoom)
      .applyQuaternion(this.cam.quaternion)
      .add(this._camOffset.set(cam.x, -cam.y, 0));
    this.cam.updateMatrixWorld();
    let plan = schedule(project.items);
    scene.clear();
    if (this.orderedItems !== project.items) {
      this.orderedItems = project.items;
      this.lookup = new Map(project.items.map((v, i) => [v.id, i]));
      this.order = project.items
        .map((o, i) => ({ o, i }))
        .sort(
          (a, b) => (a.o.depth ?? a.o.lane ?? 0) - (b.o.depth ?? b.o.lane ?? 0),
        );
    }
    const live = this.lookup;
    for (let [id, e] of cache)
      if (!live.has(id)) {
        e.tex.dispose();
        e.mesh.material.dispose();
        cache.delete(id);
      }
    const tips = [];
    const touched = new Set();

    const byID = this.lookup;
    const audibleTracks =
      time != null && project.items.some((it) => it.actor?.sync)
        ? audible(project)
        : null;
    function phase(o, i) {
      const f = clamp((time - plan[i].draw) / o.duration, 0, 1);
      const t = f === 1 ? 1 : (f * clamp(o.cycles || 1, 1, 100)) % 1;
      return (o.inPoint ?? 0) + t * ((o.outPoint ?? 1) - (o.inPoint ?? 0));
    }
    const frustum = this._frustum.setFromProjectionMatrix(
      this._projMatrix.multiplyMatrices(
        this.cam.projectionMatrix,
        this.cam.matrixWorldInverse,
      ),
    );
    const sphere = this._sphere;

    this.order.forEach(({ o, i }) => {
      let s = plan[i],
        f = time == null ? 1 : phase(o, i);
      if (time != null && (time < s.draw || (o.hideAfter && time >= s.end)))
        return;
      if (time != null && o.motion?.length) o = animated(o, f);
      if (time != null && o.parent) {
        const visited = new Set([o.id]);
        let id = o.parent;
        while (id && byID.has(id) && !visited.has(id)) {
          visited.add(id);
          const j = byID.get(id),
            p = project.items[j],
            a = animated(p, phase(p, j));
          o = { ...o, x: o.x + a.x - p.x, y: o.y + a.y - p.y };
          id = p.parent;
        }
      }
      sphere.center.set(o.x, -o.y, 0);
      sphere.radius = Math.hypot(o.w, o.h) * (o.effect === "Move" ? 1.6 : 1.15);
      if (!frustum.intersectsSphere(sphere)) return;
      if (o.invisible) return;
      if (o.actor && time != null) {
        const a = o.actor,
          sec = (o.timeOffset || 0) + Math.max(0, time - s.draw);
        let mouth = 0,
          viseme;
        if (a.sync && audibleTracks)
          for (const voice of audibleTracks) {
            if (
              (a.speaker && voice.id !== a.speaker) ||
              voice.role !== "Voice" ||
              time < voice.start ||
              time >= voice.start + voice.length
            )
              continue;
            if (voice.cues?.length) {
              const local = time - voice.start + voice.trim;
              let l = 0,
                r = voice.cues.length;
              while (l < r) {
                let mid = (l + r) >> 1;
                if (voice.cues[mid].end <= local) l = mid + 1;
                else r = mid;
              }
              const cue = voice.cues[l];
              viseme = cue && cue.start <= local ? cue.value : "X";
              break;
            }
            const buf = buffers.get(voice.src);
            if (!buf) continue;
            const data = buf.getChannelData(0),
              idx = Math.floor(
                (time - voice.start + voice.trim) * buf.sampleRate,
              );
            let sum = 0;
            for (let j = 0; j < 800; j += 8)
              sum += Math.abs(data[idx + j] || 0);
            mouth = Math.max(mouth, Math.min(14, Math.round(sum * 1.6)));
          }
        const strideWave = Math.sin(sec * 7 * (a.tempo || 1)),
          step = Math.round(strideWave * 5) / 5;
        const acting = a.acting?.findLast((k) => k.at <= f);
        const target = byID.get(a.target);
        if (a.breathe) {
          const rise = Math.sin(sec * 3.3) * 0.006 * a.breathe * o.h;
          o = { ...o, h: o.h + rise, y: o.y - rise / 2 };
        }
        const basePose = rig.pose(a, f);
        const cfg = {
          ...a,
          walkPhase: ((sec * 7 * (a.tempo || 1)) / (2 * Math.PI)) % 1,
          blink:
            a.alive &&
            ((sec + 0.8) % 3.73 < 0.14 || (sec + 1.55) % 5.91 < 0.09),
          gaze:
            target != null
              ? clamp(
                  Math.round(
                    ((animated(
                      project.items[target],
                      phase(project.items[target], target),
                    ).x -
                      o.x) *
                      6) /
                      o.w,
                  ),
                  -3,
                  3,
                )
              : (a.gaze || 0) +
                (a.alive ? Math.round(Math.sin(sec * 1.63)) : 0),
          bones: a.sway
            ? {
                ...basePose,
                Head: (basePose.Head || 0) + Math.sin(sec * 3) * a.sway,
              }
            : basePose,
          viseme: acting?.viseme || viseme,
          mood: acting
            ? acting.mood
            : f >= (a.emotionAt ?? 0.6) && a.endMood >= 0
              ? a.endMood
              : a.mood,
        };
        o = {
          ...o,
          svg: rig.character(
            cfg,
            a.action,
            step,
            a.sync
              ? mouth
              : a.action === "Talking"
                ? Math.round((strideWave + 1) * 6)
                : 0,
          ),
        };
        if (a.action === "Walking" && !a.gait)
          o.y -= Math.abs(step) * o.h * 0.022;
      }
      let raw = f;
      if (time != null && !["Draw", "Erase", "Reverse draw"].includes(o.effect))
        f = ease(o, f);
      const draw =
        o.effect === "Wipe"
          ? raw
          : ["Draw", "Reverse draw"].includes(o.effect)
            ? f
            : o.effect === "Erase" && time != null
              ? 1 - f
              : 1;
      if (draw === 0) return;
      if (o.effect === "Reverse draw")
        o = { ...o, reverse: !o.reverse, backwards: !o.backwards };
      if (project.paper === "Blackboard" && !o.color)
        o = { ...o, color: "#f5f5e7", chalkboard: true };
      const factor = (((cam.zoom / 100) * H) / 1080) * 1.4;
      // Reuse texture allocations through small zoom increments.
      const bucket = (n) =>
        Math.min(4096, Math.max(32, Math.ceil((n * factor) / 32) * 32));
      let w = bucket(o.w),
        h = bucket(o.h);
      touched.add(o.id);
      let e = cache.get(o.id);
      if (!e) {
        const c = document.createElement("canvas"),
          tex = new T.CanvasTexture(c);
        tex.colorSpace = T.SRGBColorSpace;
        let mesh = new T.Mesh(
          this.plane,
          new T.MeshBasicMaterial({
            map: tex,
            transparent: true,
            depthTest: false,
            depthWrite: false,
            side: T.DoubleSide,
          }),
        );
        mesh.material.forceSinglePass = true;
        e = { c, tex, mesh };
        cache.set(o.id, e);
      }
      if (e.svg !== o.svg) {
        e.svg = o.svg;
        e.geom = o.svg ? parse(o.svg) : null;
        for (let p of e.geom?.paths || []) {
          const segs = p.d.split(/(?=M)/).filter(Boolean);
          p.parts =
            segs.length === 1
              ? [{ line: p.line, len: p.len }]
              : segs.map((d) => {
                  let n = p.node.cloneNode();
                  n.setAttribute("d", d);
                  return { line: new Path2D(d), len: n.getTotalLength() };
                });
        }
      }
      let key = [
        w,
        h,
        draw,
        o.lineReveal,
        o.text,
        o.font,
        o.fill,
        o.color,
        o.weight,
        o.reverse,
        o.backwards,
        o.chalkboard,
        o.outlineFirst,
        o.lift,
        o.dynamics,
        o.corner,
        o.mask,
        arrayKey(o.penData),
        o.natural,
        o.medium,
        o.pressure,
        o.wobble,
        o.wash,
        o.brush,
        arrayKey(o.route),
      ].join("|");
      if (o.video || e.key !== key || e.last !== o.svg || e.image !== o.image) {
        // WebGL texture storage has immutable dimensions. Reallocate on zoom
        // or resolution changes so the last frame cannot bleed into this one.
        if (e.c.width !== w || e.c.height !== h) {
          e.tex.dispose();
          e.c.width = w;
          e.c.height = h;
          e.tex = new T.CanvasTexture(e.c);
          e.tex.colorSpace = T.SRGBColorSpace;
          e.mesh.material.map = e.tex;
        }
        e.tip = paint(e.c, o, e.geom, draw);
        if (o.mask === "Oval" || o.mask === "Diamond") {
          const ctx = e.c.getContext("2d");
          ctx.resetTransform();
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = "destination-in";
          ctx.fillStyle = "#000";
          ctx.shadowBlur = 0;
          ctx.beginPath();
          if (o.mask === "Oval")
            ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
          else {
            ctx.moveTo(w / 2, 0);
            ctx.lineTo(w, h / 2);
            ctx.lineTo(w / 2, h);
            ctx.lineTo(0, h / 2);
          }
          ctx.fill();
        }
        e.tex.needsUpdate = true;
        e.key = key;
        e.last = o.svg;
        e.image = o.image;
      }
      const mesh = e.mesh,
        k = o.effect === "Scale" ? f : 1;
      mesh.scale.set(
        o.w * k * (o.flip ? -1 : 1),
        o.h * k * (o.flipY ? -1 : 1),
        1,
      );
      mesh.position.set(
        o.x - (o.effect === "Move" ? (1 - f) * o.w : 0),
        -o.y,
        0,
      );
      mesh.rotation.z =
        -(o.angle + (o.effect === "Rotate" ? (f - 1) * 180 : 0)) * rad;
      mesh.material.opacity =
        ((o.opacity ?? 100) / 100) *
        (o.effect === "Fade" ? f : 1) *
        (time != null && o.fadeOut
          ? clamp((s.end - time) / o.fadeOut, 0, 1)
          : 1);
      scene.add(mesh);
      if (
        draw < 1 &&
        o.effect !== "Wipe" &&
        !o.hideHand &&
        project.hand !== "Hidden" &&
        o.penStyle?.hand !== "Hidden" &&
        handVisible(o, raw)
      ) {
        let pt = mesh.localToWorld(
          this._tipVec.set(e.tip[0] - 0.5, 0.5 - e.tip[1], 0),
        );
        if (!(o.outlineFirst && draw > 0.78))
          tips.push([
            ...this.project(pt.x, -pt.y),
            (e.tip[2] || 0) * (o.flipY ? -1 : 1) * (o.flip ? -1 : 1) +
              (o.flip ? Math.PI : 0) +
              (o.angle + cam.roll) * rad,
            e.tip[3] || 0,
            o.effect === "Erase",
            (o.penStyle ? o.penStyle.autoSide : project.autoSide)
              ? this.project(mesh.position.x, -mesh.position.y)[0]
              : 0.5,
            o.penStyle,
            Math.min(1, raw * 12, (1 - raw) * 12),
          ]);
      }
    });
    // Keep recently visible drawings first, evict offscreen canvases above the soft budget.
    let pixels = 0;
    for (const [id, e] of cache)
      if (touched.has(id)) pixels += e.c.width * e.c.height;
    for (const [id, e] of cache) {
      if (touched.has(id)) continue;
      if ((pixels += e.c.width * e.c.height) > 32 * 1024 * 1024) {
        e.tex.dispose();
        e.mesh.material.dispose();
        cache.delete(id);
      }
    }
    if (!flat) renderer.render(scene, this.cam);
    let ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.reset();
    ctx.fillStyle =
      project.paper === "Blackboard"
        ? "#203938"
        : project.paper === "Notebook"
          ? "#fffef6"
          : "white";
    if (project.paper === "Glassboard") {
      const grad = ctx.createLinearGradient(0, 0, W, H);
      ["#b5dce1", "#f3ffff", "#c1e0eb", "#eeffff"].forEach((color, i) =>
        grad.addColorStop(i / 3, color),
      );
      ctx.fillStyle = grad;
    }
    ctx.fillRect(0, 0, W, H);
    if (project.paper === "Notebook") {
      ctx.fillStyle = "#b7d7ed";
      for (let y = H / 22; y < H; y += H / 22)
        ctx.fillRect(0, y, W, Math.max(1, H / 850));
      ctx.fillStyle = "#f6afab";
      ctx.fillRect(W * 0.1, 0, W / 900, H);
    }
    if (project.transparent) ctx.clearRect(0, 0, W, H);
    if (flat) {
      const units = (H * cam.zoom) / 108000;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "low";
      for (const mesh of scene.children) {
        const [x, y] = this.project(mesh.position.x, -mesh.position.y);
        ctx.save();
        ctx.translate(x * W, y * H);
        ctx.rotate(cam.roll * rad - mesh.rotation.z);
        ctx.scale(Math.sign(mesh.scale.x), Math.sign(mesh.scale.y));
        ctx.globalAlpha = clamp(mesh.material.opacity, 0, 1);
        const w = units * Math.abs(mesh.scale.x),
          h = units * Math.abs(mesh.scale.y);
        if (w && h)
          ctx.drawImage(mesh.material.map.image, -w / 2, -h / 2, w, h);
        ctx.restore();
      }
      ctx.restore();
    } else ctx.drawImage(renderer.domElement, 0, 0);
    for (let point of tips) {
      const style = point[6]
        ? Object.fromEntries(
            Object.entries(point[6]).map(([k, v]) => [k, v ?? undefined]),
          )
        : project;
      const fade = ["Fade", "Slide", "Reach", "Swing"].includes(style.arrival)
        ? clamp(point[7], 0, 1)
        : 1;
      const side =
        point[5] > 0.78 ? "Left" : point[5] < 0.22 ? "Right" : style.side;
      const mirror = side === "Left" ? -1 : 1,
        reach = (1 - fade) ** 2;
      const edge = clamp((point[1] - 0.72) * 4, 0, 1);
      const pose =
        style.wristMode === "Edge aware"
          ? -0.73 * edge
          : style.wristMode === "Expressive"
            ? 0.18 * Math.cos(point[2]) + 0.08 * Math.sin((time || 0) * 6)
            : 0;
      const lift = (style.liftHeight ?? 100) / 100;
      ctx.save();
      ctx.globalAlpha *= fade;
      drawHand(
        ctx,
        point[0] * W +
          mirror *
            H *
            reach *
            (style.arrival === "Reach"
              ? 0.28
              : style.arrival === "Swing"
                ? 0.14
                : 0),
        point[1] * H +
          (style.arrival === "Swing"
            ? H * 0.19 * Math.sin(Math.PI * reach)
            : 0) +
          H *
            ((style.arrival === "Slide" ? 0.14 * (1 - fade) ** 2 : 0) -
              0.018 * (lift - 1) * point[3]),
        {
          ...style,
          side,
          grip:
            (1 - point[3]) *
              (0.68 * Math.cos(point[2]) + 0.32 * Math.sin((time || 0) * 9)) -
            point[3],
          wrist:
            (style.arrival === "Swing" ? 0.6 * reach : 0) +
            pose +
            (style.wristMode === "Steady" ? 0 : (style.flex ?? 1)) *
              (0.16 * Math.sin(point[2]) +
                0.04 * Math.cos((time || 0) * 4) +
                point[3] * 0.11),
          liftAmount: Math.min(1, point[3] * lift),
          erasing: point[4],
        },
        H / 850,
      );
      ctx.restore();
    }
    if (time != null)
      for (const sub of project.captions || [])
        if (time >= sub.start && time < sub.end) {
          ctx.font =
            "600 " + Math.round(H * 0.047) + 'px "Segoe UI",sans-serif';
          const width = Math.min(
            W * 0.93,
            ctx.measureText(sub.text).width + H * 0.06,
          );
          ctx.fillStyle = "#111827e6";
          ctx.fillRect((W - width) / 2, H * 0.857, width, H * 0.083);
          ctx.fillStyle = "white";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(sub.text, W / 2, H * 0.899, width - H * 0.035);
        }
    return canvas;
  }
}
