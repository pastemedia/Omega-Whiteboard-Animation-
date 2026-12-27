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
  source.buffer = buffers.get(track.src);
  source.connect(ctx.destination);
  source.start(0, track.trim, track.length);
  const data = (await ctx.startRendering()).getChannelData(0),
    r = new model.KaldiRecognizer(16000);
  r.setWords(true);
  const captions = [];
  let pending;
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
    pending?.();
  }
  r.on("result", accept);
  r.on("partialresult", () => pending?.());
  async function send(fn) {
    await new Promise((resolve, reject) => {
      let timer = setTimeout(
        () => reject(Error("Speech worker timed out")),
        60000,
      );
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
    await send(() => r.retrieveFinalResult());
  } finally {
    r.remove();
  }
  if (!captions.length)
    throw Error("No English speech detected in this track.");
  return captions;
}
const stamp = (t) =>
  new Date(Math.round(t * 1000)).toISOString().slice(11, 23).replace(".", ",");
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
  const seconds = (t) =>
    t
      .replace(",", ".")
      .split(":")
      .reduce((n, x) => 60 * n + Number(x), 0);
  let list = text
    .replace(/\r/g, "")
    .trim()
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
