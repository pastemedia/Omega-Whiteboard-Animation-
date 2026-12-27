// Keep occluding fills in their original stack. Plan each run of line art
// independently and fall back to the source if the greedy route is longer.
const ends = (p) => [
  p.node.getPointAtLength(0),
  p.node.getPointAtLength(p.len),
];
const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
export function travelLength(rows, cache = null) {
  let sum = 0,
    at;
  for (const p of rows) {
    const e = cache?.get(p.node) || ends(p),
      b = Number(!!p.backwards);
    if (at) sum += distance(at, e[b]);
    at = e[1 - b];
  }
  return sum;
}
export function planStrokes(rows, clean = false) {
  const seen = new Set(),
    epCache = new Map(),
    out = [],
    group = [];
  let at;
  function getEnds(row) {
    let e = epCache.get(row.node);
    if (!e) {
      e = ends(row);
      epCache.set(row.node, e);
    }
    return e;
  }
  function flush() {
    while (group.length) {
      let index = 0,
        flip = !!group[0].row.backwards,
        best = Infinity;
      if (at)
        for (let i = 0; i < group.length; i++) {
          for (let k = 0; k < 2; k++) {
            const pt = group[i].points[k],
              score = (pt.x - at.x) ** 2 + (pt.y - at.y) ** 2;
            if (score < best) {
              index = i;
              best = score;
              flip = k === 1;
            }
          }
        }
      const { row, points } = group.splice(index, 1)[0];
      out.push({ ...row, backwards: flip });
      at = points[flip ? 0 : 1];
    }
  }
  const filtered = rows.filter((p) => {
    if (p.fixed || p.fill !== "none") {
      seen.clear();
      return true;
    }
    if (!clean || p.opacity !== 1 || p.stroke === "none") return true;
    const key = JSON.stringify([p.d, p.stroke, p.width, p.rule]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  for (const row of filtered) {
    const points = getEnds(row);
    if (row.fixed || row.fill !== "none") {
      flush();
      out.push(row);
      at = points[row.backwards ? 0 : 1];
      continue;
    }
    group.push({ row, points });
    if (group.length === 512) flush();
  }
  flush();
  return travelLength(out, epCache) <= travelLength(filtered, epCache)
    ? out
    : filtered;
}

// One segment per lift. Use the same direction and path lengths as playback.
export function jumps(rows) {
  if (rows.length < 2) return [];
  const result = [];
  let prev = ends(rows[0])[rows[0].backwards ? 0 : 1];
  for (let i = 1; i < rows.length; i++) {
    const p = rows[i],
      e = ends(p),
      v = e[p.backwards ? 1 : 0];
    result.push({
      x1: prev.x,
      y1: prev.y,
      x2: v.x,
      y2: v.y,
      length: distance(prev, v),
      index: i,
    });
    prev = e[p.backwards ? 0 : 1];
  }
  return result;
}
