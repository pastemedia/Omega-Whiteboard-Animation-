import { soften } from "./deess";
import { mixGain } from "./fidelity";
export const audio = new AudioContext(),
  buffers = new Map();
export function read(blob) {
  return new Promise((res, rej) => {
    let r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });
}
export async function decode(src) {
  if (buffers.has(src)) return buffers.get(src);
  if (!/^data:[^,]*;base64,/.test(src)) throw Error("Invalid audio");
  let bytes = Uint8Array.fromBase64(src.split(",")[1]);
  const data = await audio.decodeAudioData(bytes.buffer);
  buffers.set(src, data);
  return data;
}
const waveCache = new Map();
export function pruneAudio(activeSources = new Set()) {
  for (const key of buffers.keys())
    if (!activeSources.has(key)) buffers.delete(key);
  for (const key of waveCache.keys())
    if (!activeSources.has(key)) waveCache.delete(key);
}
export function waveform(src) {
  if (waveCache.has(src)) return waveCache.get(src);
  const buf = buffers.get(src);
  if (!buf) return "";
  let a = buf.getChannelData(0),
    points = [];
  for (let i = 0; i < 220; i++) {
    let peak = 0;
    for (
      let j = Math.floor((i * a.length) / 220);
      j < ((i + 1) * a.length) / 220;
      j += Math.max(1, Math.floor(a.length / 22000))
    )
      peak = Math.max(peak, Math.abs(a[j]));
    points.push("M" + i + " " + (22 - peak * 21) + "v" + (peak * 42 + 0.5));
  }
  let d = points.join(" ");
  waveCache.set(src, d);
  return d;
}
export function channels(p) {
  return [
    p.voice && { role: "Voice", ...p.voice, id: "voice" },
    p.music && { role: "Music", ...p.music, id: "music" },
    ...(p.sounds || []),
  ].filter(Boolean);
}
export function audible(p) {
  let a = channels(p);
  return a.filter((t) => !t.mute && (!a.some((x) => x.solo) || t.solo));
}
const softCache = new WeakMap();
const cleanCache = new WeakMap();
export function mix(ctx, project, from, only = null) {
  let playing = [];
  let tracks = audible(project),
    voices = tracks.filter((t) => t.role === "Voice");
  for (let t of tracks) {
    if (only && t.id !== only) continue;
    if (!t || from >= t.start + t.length) continue;
    let source = ctx.createBufferSource(),
      gain = ctx.createGain();
    let inputBuffer = buffers.get(t.src);
    if (!inputBuffer) throw Error("Audio source has not loaded");
    if (t.gate) {
      const src = inputBuffer;
      if (!cleanCache.has(src)) cleanCache.set(src, gateVoice(src));
      inputBuffer = cleanCache.get(src);
    }
    if (t.deEss > 0 && inputBuffer && inputBuffer.sampleRate >= 16000) {
      const src = inputBuffer;
      const amount = Math.min(12, Number(t.deEss));
      if (softCache.get(src)?.amount !== amount)
        softCache.set(src, { amount, buffer: soften(src, ctx.createBuffer(src.numberOfChannels,src.length,src.sampleRate),amount) });
      inputBuffer = softCache.get(src).buffer;
    }
    source.buffer = inputBuffer;
    let tail = source;
    if (t.enhance) {
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 90;
      const eq = ctx.createBiquadFilter();
      eq.type = "peaking";
      eq.frequency.value = 3200;
      eq.gain.value = 3;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -21;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.005;
      tail = source.connect(hp).connect(eq).connect(compressor);
    }
    if (t.ratio > 1) {
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.ratio.value = Math.min(t.ratio, 12);
      compressor.attack.value = 0.008;
      compressor.release.value = 0.18;
      tail = tail.connect(compressor);
    }
    if (t.hum === 50 || t.hum === 60) {
      for (const frequency of [t.hum, 2 * t.hum, 3 * t.hum]) {
        const notch = ctx.createBiquadFilter();
        notch.type = "notch";
        notch.frequency.value = frequency;
        notch.Q.value = 17;
        tail = tail.connect(notch);
      }
    }
    for (const [type, frequency, gain] of [
      ["lowshelf", 180, t.bass],
      ["peaking", t.midHz || 2300, t.midGain],
      ["highshelf", 6500, t.treble],
    ]) {
      if (!gain) continue;
      const band = ctx.createBiquadFilter();
      band.type = type;
      band.frequency.value = frequency;
      band.Q.value = type === "peaking" ? t.bandQ || 1 : 0.7;
      band.gain.value = gain;
      tail = tail.connect(band);
    }
    if (t.limit) {
      const limit = ctx.createDynamicsCompressor();
      limit.threshold.value = -3;
      limit.knee.value = 0;
      limit.ratio.value = 20;
      limit.attack.value = 0.001;
      limit.release.value = 0.09;
      tail = tail.connect(limit);
    }
    const pan = ctx.createStereoPanner();
    pan.pan.value = t.pan || 0;
    tail.connect(gain).connect(pan).connect(ctx.destination);
    const offset = Math.max(0, from - t.start),
      start = ctx.currentTime + Math.max(0, t.start - from);
    const fadeIn = t.fadeIn ?? t.fade ?? 0,
      fadeOut = t.fadeOut ?? t.fade ?? 0;
    function volume(s) {
      let v = Math.min(
        fadeIn > 0 ? Math.min(1, s / fadeIn) : 1,
        fadeOut > 0 ? Math.min(1, (t.length - s) / fadeOut) : 1,
      );
      let duck = 1;
      if (t.role === "Music" && project.duck)
        for (const voice of voices) {
          let overlap = Math.min(
            t.start + s - voice.start,
            voice.start + voice.length - t.start - s,
          );
          duck = Math.min(
            duck,
            1 - 0.72 * Math.max(0, Math.min(1, 1 + overlap / 0.18)),
          );
        }
      return v * t.volume * duck;
    }
    let points = [
      offset,
      t.length,
      fadeIn,
      t.length - fadeOut,
      t.length / 2,
    ];
    for (const voice of voices) {
      let delta = voice.start - t.start;
      points.push(
        delta - 0.18,
        delta,
        delta + voice.length,
        delta + voice.length + 0.18,
      );
    }
    gain.gain.setValueAtTime(volume(offset), start);
    for (let s of points.filter(Number.isFinite).sort((a, b) => a - b))
      if (s > offset && s <= t.length)
        gain.gain.linearRampToValueAtTime(volume(s), start + s - offset);
    source.start(start, t.trim + offset, t.length - offset);
    playing.push(source);
  }
  return () =>
    playing.forEach((s) => {
      try {
        s.stop();
      } catch {}
      try {
        s.disconnect();
      } catch {}
    });
}
export async function wav(project, seconds, only = null) {
  if (!(seconds > 0) || !audible(project).some((t) => !only || t.id === only))
    return null;
  let ctx = new OfflineAudioContext(2, Math.ceil(seconds * 44100), 44100);
  mix(ctx, project, 0, only);
  let data = await ctx.startRendering(),
    n = data.length * 4,
    b = new ArrayBuffer(44 + n),
    d = new DataView(b);
  function str(i, s) {
    for (let c of s) d.setUint8(i++, c.charCodeAt(0));
  }
  str(0, "RIFF");
  d.setUint32(4, n + 36, true);
  str(8, "WAVEfmt ");
  d.setUint32(16, 16, true);
  d.setUint16(20, 1, true);
  d.setUint16(22, 2, true);
  d.setUint32(24, 44100, true);
  d.setUint32(28, 176400, true);
  d.setUint16(32, 4, true);
  d.setUint16(34, 16, true);
  str(36, "data");
  d.setUint32(40, n, true);
  const scale =
    project.masterMix && !only ? mixGain(data, project.loudness) : 1;
  const L = data.getChannelData(0),
    R = data.getChannelData(1);
  for (let i = 0; i < L.length; i++) {
    const pos = 44 + i * 4;
    d.setInt16(pos, Math.max(-1, Math.min(1, L[i] * scale)) * 32767, true);
    d.setInt16(pos + 2, Math.max(-1, Math.min(1, R[i] * scale)) * 32767, true);
  }
  return new Uint8Array(b);
}
// Offline noise gate with a short fade at each boundary and peak headroom.
export function gateVoice(input) {
  const data = audio.createBuffer(
    input.numberOfChannels,
    input.length,
    input.sampleRate,
  );
  if (!input.length) return data;
  const n = Math.max(1, Math.floor(input.sampleRate * 0.02)),
    amp = [];
  for (let i = 0; i < input.length; i += n) {
    const end = Math.min(i + n, input.length);
    let energy = 0;
    for (let c = 0; c < input.numberOfChannels; c++) {
      const src = input.getChannelData(c);
      for (let j = i; j < end; j++) energy += src[j] * src[j];
    }
    amp.push(Math.sqrt(energy / ((end - i) * input.numberOfChannels)));
  }
  const floor = Math.min(
    0.025,
    Math.max(
      0.0015,
      amp.slice().sort((a, b) => a - b)[Math.floor(amp.length * 0.12)] * 1.9,
    ),
  );
  let peak = 0;
  for (let c = 0; c < input.numberOfChannels; c++) {
    const src = input.getChannelData(c),
      out = data.getChannelData(c);
    let gain = 1;
    for (let j = 0; j < input.length; j++) {
      const i = Math.floor(j / n),
        target =
          Math.max(amp[i - 1] || 0, amp[i], amp[i + 1] || 0) > floor ? 1 : 0.18;
      gain +=
        (target - gain) / (input.sampleRate * (target > gain ? 0.004 : 0.07));
      out[j] = src[j] * gain;
      peak = Math.max(peak, Math.abs(out[j]));
    }
  }
  for (let c = 0; c < data.numberOfChannels; c++) {
    const out = data.getChannelData(c),
      boost = Math.min(3, 0.9 / Math.max(peak, 0.001));
    for (let i = 0; i < out.length; i++) out[i] *= boost;
  }
  return data;
}
