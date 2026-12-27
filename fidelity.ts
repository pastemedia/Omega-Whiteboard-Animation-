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
export function mixGain(data) {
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
          y = a[i + 1] || 0;
        total += x * x;
        peak = Math.max(peak, Math.abs(x));
        const h = (y - (a[i - 1] || 0)) / 2,
          k = ((a[i + 2] || 0) - x) / 2;
        const b = 3 * (y - x) - 2 * h - k,
          d = 2 * (x - y) + h + k;
        for (let n = 1; n < 4; n++) {
          const t = n * 0.25;
          peak = Math.max(peak, Math.abs(x + t * (h + t * (b + t * d))));
        }
      }
      if (total > (end - start) * 0.00001) {
        energy += total;
        frames += end - start;
      }
    }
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
  const from = Math.round(t.trim * rate),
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
