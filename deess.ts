// Centred moving average separates a high band without delaying the voice.
// Both stereo channels follow the same gain envelope.
export function soften(input, output, maxDb) {
  const rate = input.sampleRate,
    r = Math.max(1, Math.round(rate / 18000));
  const channels = Array.from({ length: input.numberOfChannels }, (_, i) =>
    input.getChannelData(i),
  );
  const out = channels.map((_, i) => output.getChannelData(i));
  const attack = 1 - Math.exp(-1 / (0.002 * rate)),
    release = 1 - Math.exp(-1 / (0.065 * rate));
  const amount = Math.min(12, Math.max(0, maxDb));
  let high = 0,
    low = 0;
  const bands = new Float64Array(channels.length);
  for (let i = 0; i < input.length; i++) {
    let peak = 0,
      base = 0;
    for (let k = 0; k < channels.length; k++) {
      const a = channels[k];
      let sum = 0;
      for (let j = i - r; j <= i + r; j++)
        sum += a[Math.max(0, Math.min(input.length - 1, j))];
      const mean = sum / (2 * r + 1);
      bands[k] = a[i] - mean;
      peak = Math.max(peak, Math.abs(bands[k]));
      base = Math.max(base, Math.abs(mean));
    }
    high += (peak - high) * (peak > high ? attack : release);
    low += (base - low) * (base > low ? attack : release);
    const activity = Math.min(
      1,
      Math.max(0, (high - 0.008 - 0.35 * low) / (0.045 + 0.25 * low)),
    );
    const reduction = 1 - Math.pow(10, (-amount * activity) / 20);
    for (let k = 0; k < channels.length; k++)
      out[k][i] = channels[k][i] - bands[k] * reduction;
  }
  return output;
}
