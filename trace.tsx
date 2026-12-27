import React, { useState, useRef, useEffect, useMemo } from "react";
import { zipSync, strToU8 } from "fflate";
import { parse, uid } from "./engine";
const api = window.ink;
const SVG_NS = "http://www.w3.org/2000/svg";
// Preserve paint order for filled layers. Greedy pen travel applies only to open strokes.
export function travel(svg) {
  const g = parse(svg);
  if (g.paths.some((p) => p.fill !== "none") || g.paths.length > 3000)
    return svg;
  const rest = g.paths.map((p) => ({
    ...p,
    a: p.node.getPointAtLength(0),
    b: p.node.getPointAtLength(p.len),
  }));
  const doc = document.implementation.createDocument(SVG_NS, "svg", null);
  const root = doc.documentElement;
  root.setAttribute("xmlns", SVG_NS);
  root.setAttribute("viewBox", "0 0 " + g.w + " " + g.h);
  root.setAttribute("fill", "none");
  root.setAttribute("stroke-linecap", "round");
  root.setAttribute("stroke-linejoin", "round");
  let cur = { x: 0, y: 0 };
  while (rest.length) {
    let best = Infinity,
      index = 0,
      back = false;
    for (let i = 0; i < rest.length; i++) {
      const { a, b } = rest[i];
      const da = (a.x - cur.x) ** 2 + (a.y - cur.y) ** 2,
        db = (b.x - cur.x) ** 2 + (b.y - cur.y) ** 2;
      if (Math.min(da, db) < best) {
        index = i;
        best = Math.min(da, db);
        back = db < da;
      }
    }
    const p = rest[index];
    rest[index] = rest[rest.length - 1];
    rest.pop();
    cur = back ? p.a : p.b;
    const el = doc.createElementNS(SVG_NS, "path");
    el.setAttribute("d", p.d);
    el.setAttribute("stroke", p.stroke);
    el.setAttribute("stroke-width", String(p.width));
    el.setAttribute("data-speed", String(p.speed));
    if (back) el.setAttribute("data-reverse", "1");
    root.appendChild(el);
  }
  return new XMLSerializer().serializeToString(root);
}
async function trace(file, settings) {
  const im = await createImageBitmap(file);
  const c = document.createElement("canvas");
  let w, h, rgba;
  try {
    const k = Math.min(1, settings.detail / Math.max(im.width, im.height));
    w = c.width = Math.max(1, Math.round(im.width * k));
    h = c.height = Math.max(1, Math.round(im.height * k));
    const ctx = c.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(im, 0, 0, w, h);
    rgba = ctx.getImageData(0, 0, w, h).data;
  } finally {
    im.close();
  }
  const lines = settings.mode !== "Colour poster";
  const options = {
    ...(lines
      ? {
          mode: "lineart",
          clustering: "bw",
          binaryThreshold: settings.threshold,
          adaptive: settings.adaptive,
        }
      : { preset: "poster", mode: "spline", maxColors: settings.colors }),
    filterSpeckle: settings.dust,
    simplify: settings.smooth,
    optimize: 1,
  };
  if (settings.mode === "Centreline")
    Object.assign(options, {
      centre: true,
      threshold: settings.threshold,
      dust: settings.dust,
      smooth: settings.smooth,
    });
  const raw = await api.trace({
    rgba: new Uint8Array(rgba.buffer),
    width: w,
    height: h,
    options,
  });
  const doc = new DOMParser().parseFromString(raw, "image/svg+xml");
  if (doc.querySelector("parsererror") || doc.documentElement.localName !== "svg")
    throw Error("Invalid traced SVG output");
  doc.documentElement.setAttribute("viewBox", "0 0 " + w + " " + h);
  for (let e of doc.querySelectorAll("path,g")) {
    let fill = e.getAttribute("fill");
    if (
      !lines &&
      settings.clear &&
      /^#[a-f0-9]{6}$/i.test(fill) &&
      fill
        .slice(1)
        .match(/../g)
        .every((hex) => parseInt(hex, 16) >= settings.white)
    )
      e.remove();
    if (e.hasAttribute("stroke-width")) {
      const sw = parseFloat(e.getAttribute("stroke-width"));
      if (Number.isFinite(sw))
        e.setAttribute(
          "stroke-width",
          String(Math.max(0.25, sw * settings.weight)),
        );
    }
  }
  let svg = new XMLSerializer().serializeToString(doc.documentElement);
  if (lines && settings.order) svg = travel(svg);
  const count = parse(svg).paths.length;
  return {
    svg,
    id: uid(),
    source: c.toDataURL("image/jpeg", 0.75),
    name: file.name.replace(/\.[^.]+$/, ""),
    style: "Personal",
    category: "Traced drawings",
    count,
  };
}
export const TracePanel = React.memo(function TracePanel({
  save,
  insert,
  preview,
  selected,
}) {
  const [files, setFiles] = useState([]),
    [done, setDone] = useState([]),
    [busy, status] = useState(""),
    [errors, report] = useState([]),
    [saved, mark] = useState(false),
    cancel = useRef(false);
  useEffect(
    () => () => {
      cancel.current = true;
      api.cancelTrace();
    },
    [],
  );
  const previews = useMemo(
    () =>
      Object.fromEntries(
        done.map((a) => [a.id, "data:image/svg+xml," + encodeURIComponent(a.svg)]),
      ),
    [done],
  );
  const [settings, set] = useState({
    mode: "Line art",
    threshold: 165,
    detail: 1024,
    colors: 12,
    smooth: 1,
    dust: 3,
    weight: 1,
    adaptive: false,
    order: true,
    clear: true,
    white: 242,
  });
  function field(key, name, min, max, step = 1) {
    return (
      <label>
        {name} · {settings[key]}
        <input
          type="range"
          {...{ min, max, step }}
          value={settings[key]}
          onChange={(e) => set({ ...settings, [key]: +e.target.value })}
        />
      </label>
    );
  }
  function check(key, name) {
    return (
      <label>
        <input
          type="checkbox"
          checked={settings[key]}
          onChange={() => set({ ...settings, [key]: !settings[key] })}
        />{" "}
        {name}
      </label>
    );
  }
  function load(list) {
    const all = [...list];
    const ok = all.filter((f) => /\.(jpg|jpeg|png|webp|bmp|gif)$/i.test(f.name));
    const skipped = all.length - ok.length;
    setFiles(ok);
    setDone([]);
    report(
      skipped
        ? [skipped + " unsupported file" + (skipped === 1 ? "" : "s") + " skipped."]
        : [],
    );
    mark(false);
  }
  async function run() {
    cancel.current = false;
    setDone([]);
    report([]);
    mark(false);
    for (let [i, f] of files.entries()) {
      if (cancel.current) break;
      status(i + 1 + " / " + files.length);
      try {
        let result = await trace(f, settings);
        if (!cancel.current) setDone((d) => [...d, result]);
      } catch (e) {
        if (!cancel.current) report((d) => [...d, f.name + " — " + e.message]);
      }
    }
    status("");
  }
  return (
    <div className="scroll tracer">
      <h2>Auto Trace Studio</h2>
      <p>VTracer • local processing</p>
      <fieldset disabled={!!busy}>
        <select
          aria-label="Tracing preset"
          value=""
          onChange={(e) =>
            set({
              ...settings,
              ...[
                {
                  mode: "Line art",
                  adaptive: true,
                  order: true,
                  smooth: 1,
                  weight: 1,
                  detail: 1536,
                  dust: 2,
                },
                {
                  mode: "Line art",
                  adaptive: false,
                  threshold: 185,
                  weight: 1.3,
                  order: true,
                  smooth: 2,
                  detail: 2048,
                  dust: 5,
                },
                {
                  mode: "Colour poster",
                  colors: 16,
                  clear: true,
                  white: 241,
                  smooth: 2,
                  detail: 1536,
                  dust: 6,
                },
              ][+e.target.value],
            })
          }
        >
          <option value="" disabled>
            Tracing presets…
          </option>
          <option value="0">Scanned pencil</option>
          <option value="1">Ink lettering</option>
          <option value="2">Flat poster</option>
        </select>
        <div className="row">
          {[false, true].map((folder) => (
            <label key={String(folder)} className="file">
              {folder ? "Folder" : "Images"}
              <input
                type="file"
                multiple
                {...(folder ? { webkitdirectory: "" } : { accept: "image/*" })}
                onChange={(e) => {
                  load(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          ))}
        </div>
        {selected?.image && (
          <button
            onClick={async () =>
              load([
                new File(
                  [Uint8Array.fromBase64(selected.image.split(",")[1])],
                  selected.name + ".png",
                  {
                    type: selected.image.slice(5, selected.image.indexOf(";")),
                  },
                ),
              ])
            }
          >
            Use selected image
          </button>
        )}
        <select
          aria-label="Trace mode"
          value={settings.mode}
          onChange={(e) => set({ ...settings, mode: e.target.value })}
        >
          <option>Line art</option>
          <option>Centreline</option>
          <option>Colour poster</option>
        </select>
        {settings.mode !== "Colour poster" ? (
          <>
            {field("threshold", "Ink threshold", 1, 254)}
            {check(
              "adaptive",
              settings.mode === "Centreline"
                ? "Adaptive lighting (uneven paper)"
                : "Adaptive lighting",
            )}
            {settings.mode === "Centreline" && (
              <p>
                Use dark strokes on white paper. Curves follow the centre of
                each stroke. Check crossings and dots.
              </p>
            )}
            {field("weight", "Stroke weight", 0.25, 4, 0.25)}
            {check("order", "Minimize pen travel")}
          </>
        ) : (
          <>
            {field("colors", "Colours", 2, 48)}
            {check("clear", "Remove white fills")}
            {settings.clear && field("white", "White cutoff", 185, 255)}
          </>
        )}
        {field("detail", "Long edge (px)", 256, 2048, 128)}
        {field("smooth", "Smoothing", 0, 4, 0.25)}
        {field("dust", "Dust filter", 0, 16)}
        {!!files.length && (
          <small role="status">
            Queued:{" "}
            {files
              .slice(0, 6)
              .map((f) => f.name)
              .join(", ")}
            {files.length > 6 ? " … and " + (files.length - 6) + " more" : ""}
          </small>
        )}
        <button className="primary wide" disabled={!files.length} onClick={run}>
          Trace {files.length || ""} images
        </button>
      </fieldset>
      {busy && (
        <button
          onClick={() => {
            cancel.current = true;
            api.cancelTrace();
          }}
        >
          Cancel · {busy}
        </button>
      )}
      {errors.map((m, i) => (
        <p key={i}>{m}</p>
      ))}
      {!!done.length && !busy && (
        <>
          <button
            className="wide active"
            disabled={saved}
            onClick={() => {
              save(done.map(({ source, ...asset }) => asset));
              mark(true);
            }}
          >
            {saved ? "Saved to My library" : "Save all to My library"}
          </button>
          <button
            onClick={() =>
              done.length === 1
                ? api.writeAsset(done[0].name, "svg", strToU8(done[0].svg))
                : api.writeAsset(
                    "InkTrail drawings",
                    "zip",
                    zipSync(
                      Object.fromEntries(
                        done.map((a, i) => [
                          i +
                            "-" +
                            a.name.replace(/[^a-z0-9_-]/gi, "_") +
                            ".svg",
                          strToU8(a.svg),
                        ]),
                      ),
                    ),
                  )
            }
          >
            Export SVG{done.length > 1 ? " pack" : ""}
          </button>
        </>
      )}
      {done.map((a) => (
        <article key={a.id}>
          <details>
            <summary>Compare original</summary>
            <img className="traced" src={a.source} />
          </details>
          <img className="traced" src={previews[a.id]} />
          <small>
            {a.name} · {a.count} paths
          </small>
          <div className="row">
            <button onClick={() => preview(a)}>Preview</button>
            <button
              onClick={() => {
                const { source, ...asset } = a;
                insert(asset);
              }}
            >
              Add drawing
            </button>
          </div>
        </article>
      ))}
    </div>
  );
});
