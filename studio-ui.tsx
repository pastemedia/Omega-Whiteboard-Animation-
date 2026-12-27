import React, {
  useState as state,
  useEffect as effect,
  useMemo,
} from "react";
import { zipSync, strToU8 } from "fflate";
import { checkValue } from "./fidelity";

export const blank = () => ({
  version: 2,
  name: "Untitled board",
  items: [],
  hand: "Marker",
  profile: "Adult",
  skin: "#f3bc90",
  width: 1920,
  height: 1080,
  fps: 30,
  duck: true,
});

export const timecode = (t) =>
  [Math.floor(t / 60), Math.floor(t % 60), Math.floor(t * 100) % 100]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");

export const cuts = {
  Cut: { transition: 0, bend: 0 },
  "Gentle pan": { transition: 1.4, bend: 0, easing: "Smooth" },
  "Arc up": { transition: 1.1, bend: -23, easing: "Smooth" },
  "Arc down": { transition: 1.1, bend: 23, easing: "Smooth" },
  "Quick push": { transition: 0.4, bend: 0, easing: "Ease out" },
};

export function notify(message) {
  const text =
    typeof message === "string"
      ? message
      : message?.message || String(message || "Unexpected error");
  window.dispatchEvent(new CustomEvent("inktrail-notice", { detail: text }));
}

export function announce(message) {
  window.dispatchEvent(
    new CustomEvent("inktrail-announce", { detail: String(message || "") }),
  );
}

export const describe = (e) => notify(e);

export const isTextEntry = (el) => {
  if (!el) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag !== "INPUT") return false;
  const type = (el.type || "text").toLowerCase();
  return ![
    "range",
    "checkbox",
    "radio",
    "button",
    "submit",
    "reset",
    "color",
    "file",
  ].includes(type);
};

export function staggerPos(baseX, baseY, list, zoom) {
  let x = baseX,
    y = baseY;
  const step = 2800 / Math.max(1, zoom);
  const tol = 1500 / Math.max(1, zoom);
  for (let i = 0; i < 8; i++) {
    if (!list.some((v) => Math.hypot(v.x - x, v.y - y) < tol)) break;
    x += step;
    y += step;
  }
  return [x, y];
}

export function rectsIntersect(a, b) {
  return !(a.x2 < b.x1 || a.x1 > b.x2 || a.y2 < b.y1 || a.y1 > b.y2);
}

export function itemWorldBounds(item) {
  const rad = ((item.angle || 0) * Math.PI) / 180;
  const hw =
    (Math.abs(Math.cos(rad) * item.w) + Math.abs(Math.sin(rad) * item.h)) / 2;
  const hh =
    (Math.abs(Math.cos(rad) * item.h) + Math.abs(Math.sin(rad) * item.w)) / 2;
  return {
    x1: item.x - hw,
    y1: item.y - hh,
    x2: item.x + hw,
    y2: item.y + hh,
  };
}

export function nudgeItems(items, selectedIds, dx, dy) {
  const ids = selectedIds instanceof Set ? selectedIds : new Set(selectedIds);
  return items.map((v) =>
    ids.has(v.id) && !v.locked ? { ...v, x: v.x + dx, y: v.y + dy } : v,
  );
}

export function reorderZLayer(items, layers, targetItem, delta) {
  const reordered = layers.slice();
  const j = layers.indexOf(targetItem);
  if (j < 0) return items;
  reordered.splice(j, 1);
  reordered.splice(
    Math.max(0, Math.min(reordered.length, j + delta)),
    0,
    targetItem,
  );
  return items.map((x) => ({
    ...x,
    depth: items.length - reordered.indexOf(x),
  }));
}

export function B({
  icon: Icon,
  title,
  onClick,
  active,
  children,
  cls = "",
  ...rest
}) {
  return (
    <button
      title={title}
      aria-label={title}
      aria-pressed={active === undefined ? undefined : Boolean(active)}
      className={cls + (active ? " active" : "")}
      onClick={onClick}
      {...rest}
    >
      {Icon && <Icon size={17} strokeWidth={1.8} />}
      {children}
    </button>
  );
}

export function N({ label, value, set, min = -1e7, max = 1e7, step = 1 }) {
  const num = Number.isFinite(value) ? value : 0;
  let [v, V] = state("" + num);
  effect(() => V("" + Number(num.toFixed(3))), [num]);
  return (
    <label>
      {label}
      <input
        type="number"
        value={v}
        step={step}
        min={min}
        max={max}
        onChange={(e) => {
          V(e.target.value);
          if (
            e.target.value !== "" &&
            +e.target.value >= min &&
            +e.target.value <= max
          )
            set(+e.target.value);
        }}
        onBlur={() => V("" + num)}
      />
    </label>
  );
}

export function Select({ label, value, list, set }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {list.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}

export function image(svg) {
  if (!/<svg[^>]+xmlns=/.test(svg))
    svg = svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

const thumbnails = new Map();
export function cacheThumbnail(key, val) {
  if (thumbnails.has(key)) thumbnails.delete(key);
  thumbnails.set(key, val);
  if (thumbnails.size > 200) thumbnails.delete(thumbnails.keys().next().value);
}

export function Thumbnail({ src }) {
  const [url, setUrl] = state(thumbnails.get(src) || src);
  effect(() => {
    if (thumbnails.has(src)) {
      const hit = thumbnails.get(src);
      cacheThumbnail(src, hit);
      setUrl(hit);
      return;
    }
    setUrl(src);
    let alive = true;
    let im = new Image();
    im.onload = () => {
      if (!alive) return;
      let c = document.createElement("canvas");
      let scale = 160 / Math.max(im.width, im.height);
      if (!Number.isFinite(scale)) return;
      c.width = Math.max(1, Math.round(im.width * scale));
      c.height = Math.max(1, Math.round(im.height * scale));
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      let webp = c.toDataURL("image/webp", 0.95);
      cacheThumbnail(src, webp);
      setUrl(webp);
    };
    im.src = src;
    return () => {
      alive = false;
      im.onload = null;
      im.src = "";
    };
  }, [src]);
  return <img draggable="false" src={url} />;
}

export const SvgThumb = React.memo(function SvgThumb({ svg }) {
  const src = useMemo(() => image(svg), [svg]);
  return <Thumbnail src={src} />;
});

export function thumb(o) {
  if (o.video) return <strong>Video</strong>;
  if (o.svg) return <SvgThumb svg={o.svg} />;
  return o.image ? <Thumbnail src={o.image} /> : <strong>{o.text}</strong>;
}

export function Curve({ o, patch }) {
  if (o.easing !== "Bézier") return null;
  let a = o.curve || [0.42, 0, 0.58, 1];
  return (
    <>
      <svg className="curve" viewBox="0 0 200 100">
        <path
          stroke="#60738d"
          fill="none"
          d={
            "M0 100L" +
            a[0] * 200 +
            " " +
            (100 - a[1] * 100) +
            " M200 0L" +
            a[2] * 200 +
            " " +
            (100 - a[3] * 100)
          }
        />
        <path
          fill="none"
          stroke="#68dfc1"
          strokeWidth="3"
          d={
            "M0 100C" +
            a[0] * 200 +
            " " +
            (100 - a[1] * 100) +
            " " +
            a[2] * 200 +
            " " +
            (100 - a[3] * 100) +
            " 200 0"
          }
        />
      </svg>
      <div className="fields">
        {a.map((v, i) => (
          <N
            key={i}
            label={["X1", "Y1", "X2", "Y2"][i]}
            min={0}
            max={1}
            step={0.05}
            value={v}
            set={(n) => patch({ curve: a.map((x, j) => (j === i ? n : x)) })}
          />
        ))}
      </div>
    </>
  );
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error)
      return (
        <div className="modal">
          <div className="dialog">
            <h2>Something went wrong</h2>
            <p>{this.state.error.message || String(this.state.error)}</p>
            <button onClick={() => this.setState({ error: null })}>
              Retry
            </button>
          </div>
        </div>
      );
    return this.props.children;
  }
}

export function pack(p) {
  const board = strToU8(JSON.stringify(p));
  return zipSync(
    { "board.json": board, "board.crc32": strToU8(checkValue(board)) },
    { level: 3 },
  );
}
