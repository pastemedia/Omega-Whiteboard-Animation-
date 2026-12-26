import { videos } from "./interchange";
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
  let ctx = document.createElement("canvas").getContext("2d");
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
export function parse(svg) {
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
        if (len > 0)
          paths.push({
            d: path,
            node,
            len,
            line: new Path2D(path),
            backwards: el.getAttribute("data-reverse") === "1",
            stroke: p.stroke === "currentColor" ? ink : p.stroke,
            fill: p.fill === "currentColor" ? ink : p.fill,
            width: (parseFloat(p["stroke-width"]) || 1) * Math.hypot(m.a, m.b),
            opacity: parseFloat(p.opacity) || 1,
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
export async function loadImage(src) {
  if (!/^data:image\/(png|jpeg|webp|gif);base64,/.test(src))
    throw Error("Unsupported image");
  let im = new Image();
  im.src = src;
  await im.decode();
  images.set(src, im);
  return im;
}
function paint(c, o, geom, f) {
  const ctx = c.getContext("2d"),
    W = c.width,
    H = c.height;
  ctx.reset();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (!geom) {
    ctx.save();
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
  let total = paths.reduce((s, p) => s + p.len, 0),
    left = total * f,
    tip = [0, 0];
  for (let p of o.reverse ? [...paths].reverse() : paths) {
    if (left <= 0) break;
    const l = Math.min(p.len, left),
      done = l >= p.len - 0.00001,
      point = done
        ? { x: 0, y: 0 }
        : p.node.getPointAtLength(
            !!o.backwards !== !!p.backwards ? p.len - l : l,
          );
    tip = [point.x / w, point.y / h];
    ctx.globalAlpha = p.opacity;
    if (p.fill !== "none" && done) {
      ctx.fillStyle = o.fill || p.fill;
      ctx.fill(p.line, p.rule);
    }
    if (p.stroke !== "none" || !done) {
      ctx.strokeStyle = o.color || (p.stroke === "none" ? p.fill : p.stroke);
      ctx.lineWidth = o.weight * (p.stroke === "none" ? w * 0.015 : p.width);
      ctx.setLineDash([]);
      if (done) ctx.stroke(p.line);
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
    left -= p.len;
  }
  return tip;
}
const v = new T.Vector3(),
  rad = Math.PI / 180;
export class Stage {
  renderer = new T.WebGLRenderer({
    alpha: false,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  scene = new T.Scene();
  cam = new T.PerspectiveCamera(45, 1, 0.1, 1e8);
  cache = new Map();
  canvas = document.createElement("canvas");
  constructor() {
    this.renderer.setClearColor(0xffffff);
    this.renderer.sortObjects = false;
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
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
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
      .add(new T.Vector3(cam.x, -cam.y, 0));
    this.cam.updateMatrixWorld();
    let tip,
      plan = schedule(project.items);
    scene.clear();
    for (let [id, e] of cache)
      if (!project.items.some((o) => o.id === id)) {
        e.mesh.geometry.dispose();
        e.tex.dispose();
        e.mesh.material.dispose();
        cache.delete(id);
      }
    const tips = [];
    project.items
      .map((o, i) => ({ o, i }))
      .sort((a, b) => (a.o.lane || 0) - (b.o.lane || 0))
      .forEach(({ o, i }) => {
        let s = plan[i],
          f = time == null ? 1 : clamp((time - s.draw) / o.duration, 0, 1);
        if (time != null && (time < s.draw || (o.hideAfter && time >= s.end)))
          return;
        if (time != null && o.motion?.length) o = animated(o, f);
        let raw = f;
        if (time != null && o.effect !== "Draw" && o.effect !== "Erase")
          f = ease(o, f);
        const draw =
          o.effect === "Wipe"
            ? raw
            : o.effect === "Draw"
              ? f
              : o.effect === "Erase" && time != null
                ? 1 - f
                : 1;
        if (draw === 0) return;
        const factor = (((cam.zoom / 100) * H) / 1080) * 1.4;
        let w = clamp(Math.ceil(o.w * factor), 32, 4096),
          h = clamp(Math.ceil(o.h * factor), 32, 4096);
        let e = cache.get(o.id);
        if (!e) {
          const c = document.createElement("canvas"),
            tex = new T.CanvasTexture(c);
          tex.colorSpace = T.SRGBColorSpace;
          let mesh = new T.Mesh(
            new T.PlaneGeometry(1, 1),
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
          for (let p of e.geom?.paths || [])
            p.parts = p.d
              .split(/(?=M)/)
              .filter(Boolean)
              .map((d) => {
                let n = p.node.cloneNode();
                n.setAttribute("d", d);
                return { line: new Path2D(d), len: n.getTotalLength() };
              });
        }
        let key = [
          w,
          h,
          draw,
          o.text,
          o.font,
          o.fill,
          o.color,
          o.weight,
          o.reverse,
          o.backwards,
        ].join("|");
        if (
          o.video ||
          e.key !== key ||
          e.last !== o.svg ||
          e.image !== o.image
        ) {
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
        if (draw < 1 && o.effect !== "Wipe" && project.hand !== "Hidden") {
          let pt = mesh.localToWorld(
            new T.Vector3(e.tip[0] - 0.5, 0.5 - e.tip[1], 0),
          );
          tips.push(this.project(pt.x, -pt.y));
        }
      });
    renderer.render(scene, this.cam);
    let ctx = canvas.getContext("2d");
    ctx.reset();
    ctx.drawImage(renderer.domElement, 0, 0);
    for (let point of tips)
      drawHand(ctx, point[0] * W, point[1] * H, project, H / 850);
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
