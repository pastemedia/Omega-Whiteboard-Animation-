// Local project consistency, supporting projects written before the manifest.
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
export function checkValue(bytes) {
  let crc = -1;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
  return ((crc ^ -1) >>> 0).toString(16).padStart(8, "0");
}
// Find a stereo-linked gain from active 50 ms windows. Check intermediate
// samples using four-phase cubic interpolation. This is not a LUFS meter.
export function mixGain(data, target = null) {
  const win = Math.max(1, Math.round(data.sampleRate * 0.05));
  let energy = 0,
    frames = 0,
    peak = 0;
  for (let c = 0; c < data.numberOfChannels; c++) {
    const a = data.getChannelData(c);
    for (let start = 0; start < a.length; start += win) {
      const end = Math.min(start + win, a.length);
      let total = 0;
      for (let i = start; i < end; i++) {
        const x = a[i],
          y = i + 1 < a.length ? a[i + 1] : 0;
        total += x * x;
        const absX = Math.abs(x);
        if (absX > peak) peak = absX;
        const prev = i > 0 ? a[i - 1] : 0,
          next2 = i + 2 < a.length ? a[i + 2] : 0;
        if (
          Math.max(Math.abs(prev), absX, Math.abs(y), Math.abs(next2)) * 1.25 >
          peak
        ) {
          const h = (y - prev) / 2,
            k = (next2 - x) / 2;
          const b = 3 * (y - x) - 2 * h - k,
            d = 2 * (x - y) + h + k;
          for (let n = 1; n < 4; n++) {
            const t = n * 0.25;
            const p = Math.abs(x + t * (h + t * (b + t * d)));
            if (p > peak) peak = p;
          }
        }
      }
      if (total > (end - start) * 0.00001) {
        energy += total;
        frames += end - start;
      }
    }
  }
  if ([-14, -16, -23].includes(target)) {
    const measured = integrated(data);
    return Number.isFinite(measured)
      ? Math.min(4, 10 ** ((target - measured) / 20), 0.89 / peak)
      : 1;
  }
  return frames
    ? Math.min(
        4,
        Math.pow(10, -18 / 20) / Math.sqrt(energy / frames),
        0.89 / peak,
      )
    : 1;
}
export function voiceEdges(buffer, t) {
  const rate = buffer.sampleRate,
    block = Math.max(1, Math.round(rate * 0.02));
  const from = Math.max(0, Math.round(t.trim * rate)),
    to = Math.min(buffer.length, Math.round((t.trim + t.length) * rate));
  let first = to,
    last = from;
  for (let i = from; i < to; i += block) {
    let sum = 0,
      n = 0;
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const a = buffer.getChannelData(c);
      for (let j = i; j < Math.min(i + block, to); j += 4) {
        sum += a[j] * a[j];
        n++;
      }
    }
    if (sum / n > 0.0001) {
      first = Math.min(first, i);
      last = i + block;
    }
  }
  if (last <= first) return null;
  const start = Math.max(from, first - 4 * block);
  return {
    trim: start / rate,
    start: t.start + (start - from) / rate,
    length: (Math.min(to, last + 5 * block) - start) / rate,
  };
}

// Stereo K-weighting at the WAV mixer's fixed 44.1 kHz, 400 ms blocks with
// 75% overlap, absolute and relative gating per ITU-R BS.1770.
export function integrated(data) {
  if (data.sampleRate !== 44100) throw Error("Expected a 44.1 kHz mix");
  const step = 4410,
    ticks = new Float64Array(Math.ceil(data.length / step));
  for (let c = 0; c < data.numberOfChannels; c++) {
    const a = data.getChannelData(c);
    let z1 = 0,
      z2 = 0,
      h1 = 0,
      h2 = 0;
    for (let i = 0; i < a.length; i++) {
      const x = a[i],
        y = 1.5308412300503476 * x + z1;
      z1 = -2.650979995154729 * x + 1.6636551132560204 * y + z2;
      z2 = 1.1690790799215869 * x - 0.7125954280732254 * y;
      const v = y + h1;
      h1 = -2 * y + 1.9891696736297957 * v + h2;
      h2 = y - 0.9891990357870394 * v;
      ticks[Math.floor(i / step)] += v * v;
    }
  }
  const blocks = [];
  for (let i = 0; i + 4 <= ticks.length && (i + 4) * step <= data.length; i++)
    blocks.push(
      (ticks[i] + ticks[i + 1] + ticks[i + 2] + ticks[i + 3]) / (4 * step),
    );
  if (!blocks.length && data.length)
    blocks.push(ticks.reduce((a, b) => a + b, 0) / data.length);
  function mean(min) {
    const live = blocks.filter((x) => x > min);
    return live.reduce((a, b) => a + b, 0) / (live.length || 1);
  }
  const gate = 10 ** ((-70 + 0.691) / 10);
  return -0.691 + 10 * Math.log10(mean(Math.max(gate, mean(gate) / 10)));
}
