import { buffers } from "./audio";
import { strToU8 } from "fflate";
let loading;
async function speechModel() {
  const url = URL.createObjectURL(
    new Blob([await window.ink.english()], { type: "application/gzip" }),
  );
  try {
    return await window.Vosk.createModel(url, -1);
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function recognize(track, status, group = 8) {
  const buf = buffers.get(track?.src);
  if (!buf || !(track.length > 0))
    throw Error("Audio source has not loaded");
  status("Loading English model…");
  let model;
  try {
    model = await (loading ??= speechModel());
  } catch {
    loading = null;
    throw Error("Offline speech model failed to load");
  }
  const ctx = new OfflineAudioContext(
    1,
    Math.ceil(track.length * 16000),
    16000,
  );
  let source = ctx.createBufferSource();
  source.buffer = buf;
  source.connect(ctx.destination);
  source.start(0, track.trim, track.length);
  const data = (await ctx.startRendering()).getChannelData(0),
    r = new model.KaldiRecognizer(16000);
  r.setWords(true);
  const captions = [];
  let pending = null,
    finalOnly = false;
  function accept({ result }) {
    const words = result?.result || [];
    for (let i = 0; i < words.length; i += group) {
      const a = words.slice(i, i + group);
      captions.push({
        start: track.start + a[0].start,
        end: track.start + a.at(-1).end,
        text: a.map((w) => w.word).join(" "),
      });
    }
    const done = pending;
    pending = null;
    done?.();
  }
  r.on("result", accept);
  r.on("partialresult", () => {
    if (!finalOnly && pending) {
      const done = pending;
      pending = null;
      done();
    }
  });
  async function send(fn, waitFinal = false) {
    finalOnly = waitFinal;
    await new Promise((resolve, reject) => {
      let timer = setTimeout(() => {
        pending = null;
        reject(Error("Speech worker timed out"));
      }, 60000);
      pending = () => {
        clearTimeout(timer);
        resolve();
      };
      fn();
    });
  }
  try {
    for (let i = 0; i < data.length; i += 16000) {
      status("Transcribing " + Math.round((i / data.length) * 100) + "%");
      await send(() => r.acceptWaveformFloat(data.slice(i, i + 16000), 16000));
    }
    await send(() => r.retrieveFinalResult(), true);
  } finally {
    pending = null;
    r.remove();
  }
  if (!captions.length)
    throw Error("No English speech detected in this track.");
  return captions;
}
const stamp = (t) => {
  const totalMs = Math.max(0, Number.isFinite(t) ? Math.round(t * 1000) : 0);
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  const s = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const m = totalMin % 60;
  const h = Math.floor(totalMin / 60);
  return (
    String(h).padStart(2, "0") +
    ":" +
    String(m).padStart(2, "0") +
    ":" +
    String(s).padStart(2, "0") +
    "," +
    String(ms).padStart(3, "0")
  );
};
export function saveSRT(p, vtt = false) {
  const stampAt = (t) => (vtt ? stamp(t).replace(",", ".") : stamp(t));
  return window.ink.writeAsset(
    p.name,
    vtt ? "vtt" : "srt",
    strToU8(
      (vtt ? "WEBVTT\n\n" : "") +
        p.captions
          .map(
            (s, i) =>
              i +
              1 +
              "\n" +
              stampAt(s.start) +
              " --> " +
              stampAt(s.end) +
              "\n" +
              s.text +
              "\n",
          )
          .join("\n"),
    ),
  );
}
export function parseSRT(text) {
  const clean = String(text ?? "")
    .replace(/^\uFEFF/, "")
    .replace(/\r/g, "")
    .trim();
  if (!clean) return [];
  const seconds = (t) =>
    t
      .replace(",", ".")
      .split(":")
      .reduce((n, x) => 60 * n + Number(x), 0);
  let list = clean
    .split(/\n\s*\n/)
    .filter(
      (b) =>
        !/^WEBVTT(?:\s|$)|^NOTE(?:\s|$)|^STYLE(?:\s|$)|^REGION(?:\s|$)/.test(b),
    )
    .map((block) => {
      let lines = block.split("\n"),
        i = lines.findIndex((l) => l.includes("-->"));
      if (i < 0) throw Error("Invalid SRT");
      let [start, end] = lines[i]
        .split(/\s*-->\s*/)
        .map((t) => seconds(t.trim().split(/\s+/)[0]));
      if (!(start >= 0 && end > start && end < 86400))
        throw Error("Invalid subtitle time");
      return { start, end, text: lines.slice(i + 1).join(" ") };
    });
  return list;
}
