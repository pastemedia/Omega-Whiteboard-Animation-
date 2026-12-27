// Centred moving average separates a high band without delaying the voice.
// Both stereo channels follow the same gain envelope.
export function soften(input, output, maxDb) {
  const rate = input.sampleRate,
    len = input.length,
    r = Math.max(1, Math.round(rate / 18000)),
    win = 2 * r + 1;
  const channels = Array.from({ length: input.numberOfChannels }, (_, i) =>
    input.getChannelData(i),
  );
  const out = channels.map((_, i) => output.getChannelData(i));
  const attack = 1 - Math.exp(-1 / (0.002 * rate)),
    release = 1 - Math.exp(-1 / (0.065 * rate));
  const amount = Math.min(12, Math.max(0, maxDb));
  if (!len) return output;
  const last = len - 1;
  const sums = new Float64Array(channels.length);
  for (let k = 0; k < channels.length; k++) {
    const a = channels[k];
    let s = 0;
    for (let j = -r; j <= r; j++) s += a[j < 0 ? 0 : j > last ? last : j];
    sums[k] = s;
  }
  let high = 0,
    low = 0;
  const bands = new Float64Array(channels.length);
  for (let i = 0; i < len; i++) {
    if (i > 0) {
      const rem = i - r - 1 < 0 ? 0 : i - r - 1;
      const add = i + r > last ? last : i + r;
      if ((i & 4095) === 0) {
        for (let k = 0; k < channels.length; k++) {
          const a = channels[k];
          let s = 0;
          for (let j = i - r; j <= i + r; j++)
            s += a[j < 0 ? 0 : j > last ? last : j];
          sums[k] = s;
        }
      } else {
        for (let k = 0; k < channels.length; k++) {
          const a = channels[k];
          sums[k] += a[add] - a[rem];
        }
      }
    }
    let peak = 0,
      base = 0;
    for (let k = 0; k < channels.length; k++) {
      const a = channels[k];
      const mean = sums[k] / win;
      const band = a[i] - mean;
      bands[k] = band;
      const absBand = Math.abs(band);
      const absMean = Math.abs(mean);
      if (absBand > peak) peak = absBand;
      if (absMean > base) base = absMean;
    }
    high += (peak - high) * (peak > high ? attack : release);
    low += (base - low) * (base > low ? attack : release);
    const activity = Math.min(
      1,
      Math.max(0, (high - 0.008 - 0.35 * low) / (0.045 + 0.25 * low)),
    );
    const reduction = activity > 0 ? 1 - Math.pow(10, (-amount * activity) / 20) : 0;
    for (let k = 0; k < channels.length; k++)
      out[k][i] = channels[k][i] - bands[k] * reduction;
  }
  return output;
}
