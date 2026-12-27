// Allocate reading time, then move cuts toward quiet windows within each shot.
export function shotLengths(lines, seconds, voice?, buffer?) {
  const cost = lines.map((s) =>
    Math.sqrt(1 + [...s.replace(/\s/g, "")].length),
  );
  const sum = cost.reduce((a, b) => a + b, 0);
  let target = 0,
    last = 0;
  return cost.map((v, i) => {
    const span = (seconds * v) / sum;
    target += span;
    let cut = target;
    if (i === lines.length - 1) cut = seconds;
    else if (buffer && voice) {
      const radius = Math.min(
        0.85,
        span * 0.26,
        ((seconds * cost[i + 1]) / sum) * 0.26,
      );
      let best = Infinity;
      for (let j = -12; j <= 12; j++) {
        const t = target + (radius * j) / 12;
        const center = Math.round(
          (t - voice.start + (voice.trim || 0)) * buffer.sampleRate,
        );
        const w = Math.round(buffer.sampleRate * 0.065);
        if (
          t < voice.start ||
          t > voice.start + voice.length ||
          center < w ||
          center + w >= buffer.length
        )
          continue;
        let energy = 0;
        for (let c = 0; c < buffer.numberOfChannels; c++) {
          const a = buffer.getChannelData(c);
          for (let n = center - w; n < center + w; n += 8)
            energy += a[n] * a[n];
        }
        const score =
          Math.sqrt((energy * 4) / (w * buffer.numberOfChannels)) +
          (0.012 * Math.abs(j)) / 12;
        if (score < best) {
          best = score;
          cut = t;
        }
      }
    }
    const length = cut - last;
    last = cut;
    return length;
  });
}
export function handVisible(o, f) {
  return o.penKeys?.findLast((k) => k.at <= f)?.show ?? true;
}
export function shotPreset(base, name) {
  const k = (f, over) => ({ f, cam: { ...base, ...over } });
  const z = base.zoom;
  const shift = 15500 / z;
  switch (name) {
    case "Push in":
      return [k(1, { zoom: Math.min(3000, z * 1.22) })];
    case "Pull back":
      return [k(1, { zoom: Math.max(1, z * 0.8) })];
    case "Pan right":
      return [k(1, { x: base.x + shift })];
    case "Rise":
      return [k(1, { y: base.y - shift })];
    case "Orbit":
      return [
        k(0.5, { yaw: Math.min(65, base.yaw + 18), x: base.x + shift / 2 }),
        k(1, { yaw: Math.max(-65, base.yaw - 18), x: base.x - shift / 2 }),
      ];
    case "Overhead tilt":
      return [k(1, { pitch: Math.min(65, base.pitch + 24) })];
    default:
      return [];
  }
}
