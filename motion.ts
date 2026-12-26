import { home, clamp } from "./engine";
export function schedule(items) {
  const ends = new Map();
  return items.map((o, i) => {
    const lane = o.lane || 0,
      start = o.at ?? ends.get(lane) ?? 0;
    const draw =
      start + (!lane && ends.has(lane) && o.at == null ? o.transition : 0);
    const end = draw + o.duration + o.pause;
    ends.set(lane, Math.max(end, ends.get(lane) || 0));
    return { start, draw, end, lane };
  });
}
function cubic(a, b, t) {
  return 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3;
}
export function ease(o, f) {
  f = clamp(f, 0, 1);
  if (o.easing === "Bézier" && f > 0 && f < 1) {
    const [a, b, c, d] = o.curve || [0.42, 0, 0.58, 1];
    let lo = 0,
      hi = 1;
    for (let n = 0; n < 18; n++) {
      let x = (lo + hi) / 2;
      if (cubic(a, c, x) < f) lo = x;
      else hi = x;
    }
    return cubic(b, d, (lo + hi) / 2);
  }
  return o.easing === "Linear"
    ? f
    : o.easing === "Ease in"
      ? f * f
      : o.easing === "Ease out"
        ? 1 - (1 - f) ** 2
        : f * f * (3 - 2 * f);
}
function between(a, b, f, o, bend = 0) {
  let k = ease(o, f),
    r = {};
  for (let key of Object.keys(a)) r[key] = a[key] + (b[key] - a[key]) * k;
  if (bend) {
    const v = (4 * k * (1 - k) * bend) / 100;
    r.x -= (b.y - a.y) * v;
    r.y += (b.x - a.x) * v;
  }
  return r;
}
// The base lane owns camera motion. Overlays can start independently.
export function cameraAt(items, time) {
  let prev = home;
  let shots = schedule(items)
    .map((s, i) => ({ ...s, o: items[i] }))
    .filter((s) => !s.lane)
    .sort((a, b) => a.start - b.start);
  for (let i = 0; i < shots.length; i++) {
    let { start, draw, o } = shots[i];
    if (time < start) return prev;
    if (time < draw)
      return between(prev, o.cam, (time - start) / (draw - start), o, o.bend);
    let t = draw;
    prev = o.cam;
    const limit = Math.min(time, shots[i + 1]?.start ?? Infinity);
    for (let key of o.keys) {
      let end = draw + key.f * o.duration;
      if (limit < end) {
        prev = between(prev, key.cam, (limit - t) / (end - t), o, o.bend);
        break;
      }
      prev = key.cam;
      t = end;
    }
    if (i + 1 === shots.length || time < shots[i + 1].start) return prev;
  }
  return prev;
}
export function pose(o) {
  return {
    x: o.x,
    y: o.y,
    w: o.w,
    h: o.h,
    angle: o.angle,
    opacity: o.opacity ?? 100,
  };
}
export function animated(o, f) {
  let a = o.origin || pose(o),
    last = 0;
  for (let key of o.motion || []) {
    if (f < key.f)
      return { ...o, ...between(a, key.pose, (f - last) / (key.f - last), o) };
    a = key.pose;
    last = key.f;
  }
  return { ...o, ...a };
}
