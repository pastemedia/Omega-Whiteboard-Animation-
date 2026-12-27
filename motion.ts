import { home, clamp } from "./engine";
// Board edits replace the item array. Reuse timeline metadata for playback frames.
const schedules = new WeakMap(),
  cameraPlans = new WeakMap();
export function schedule(items) {
  if (schedules.has(items)) return schedules.get(items);
  const ends = new Map();
  const plan = items.map((o, i) => {
    const lane = o.lane || 0,
      start = o.at ?? ends.get(lane) ?? 0;
    const draw =
      start + (!lane && ends.has(lane) && o.at == null ? o.transition : 0);
    const end = draw + o.duration + o.pause;
    ends.set(lane, Math.max(end, ends.get(lane) || 0));
    return { start, draw, end, lane };
  });
  schedules.set(items, plan);
  return plan;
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
  if (!cameraPlans.has(items))
    cameraPlans.set(
      items,
      schedule(items)
        .map((s, i) => ({ ...s, o: items[i] }))
        .filter((s) => !s.lane)
        .sort((a, b) => a.start - b.start),
    );
  const shots = cameraPlans.get(items);
  // The active shot and its immediate predecessor fully determine a transition.
  let lo = 0,
    hi = shots.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (shots[mid].start <= time) lo = mid + 1;
    else hi = mid;
  }
  let first = Math.max(0, lo - 2);
  while (first > 0 && shots[first].draw > shots[first + 1]?.start) first--;
  for (let i = first; i < shots.length; i++) {
    const { start, draw, o } = shots[i];
    const nextStart = shots[i + 1]?.start ?? Infinity;
    if (time < start) return prev;
    if (time < draw) {
      if (time < nextStart)
        return between(prev, o.cam, (time - start) / (draw - start), o, o.bend);
      prev =
        draw > start
          ? between(prev, o.cam, (nextStart - start) / (draw - start), o, o.bend)
          : o.cam;
      continue;
    }
    const limit = Math.min(time, nextStart);
    const f =
      (o.inPoint ?? 0) +
      (o.duration > 0 ? clamp((limit - draw) / o.duration, 0, 1) : 1) *
        ((o.outPoint ?? 1) - (o.inPoint ?? 0));
    let t = 0;
    prev = o.cam;
    for (const key of o.keys || []) {
      if (f < key.f) {
        if (key.f > t)
          prev = between(prev, key.cam, (f - t) / (key.f - t), o, o.bend);
        break;
      }
      prev = key.cam;
      t = key.f;
    }
    if (o.trackCamera && o.motion?.length) {
      const pos = animated(o, f),
        origin = o.origin || o;
      prev = {
        ...prev,
        x: prev.x + pos.x - origin.x,
        y: prev.y + pos.y - origin.y,
      };
    }
    if (o.shake && prev.zoom > 0) {
      const size = (o.shake * 100) / prev.zoom;
      prev = {
        ...prev,
        x: prev.x + size * Math.sin(limit * 19),
        y: prev.y + size * 0.7 * Math.sin(limit * 23),
      };
    }
    if (i + 1 === shots.length || time < nextStart) return prev;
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
      return {
        ...o,
        ...(key.f > last
          ? between(a, key.pose, (f - last) / (key.f - last), o)
          : a),
      };
    a = key.pose;
    last = key.f;
  }
  return { ...o, ...a };
}

// An independent timeline is opt-in. Moving clips does not retime these keys.
export function directorCamera(project, time) {
  const cues = project.cameraCues;
  if (!project.independentCamera || !cues?.length)
    return cameraAt(project.items, time);
  const i = cues.findIndex((c) => c.time >= time);
  if (i < 0) return cues.at(-1).cam;
  if (!i) return cues[0].cam;
  const a = cues[i - 1],
    b = cues[i];
  if (b.cut && time < b.time) return a.cam;
  if (!(b.time > a.time)) return b.cam;
  return between(a.cam, b.cam, (time - a.time) / (b.time - a.time), b, b.bend);
}
