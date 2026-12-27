const path = require("node:path");
const { env, pipeline, RawImage } = require("@huggingface/transformers");
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.useFSCache = false;
env.localModelPath = path.join(__dirname, "weights") + path.sep;
const tasks = {
  semantic: ["feature-extraction", "all-MiniLM-L6-v2"],
  portrait: ["background-removal", "modnet"],
  script: ["text2text-generation", "flan-t5-small"],
  writing: ["image-to-text", "trocr-small-handwritten"],
  captions: ["automatic-speech-recognition", "whisper-tiny"],
};
async function infer({ task, data, language }) {
  const [type, model] = tasks[task];
  const pipe = await pipeline(type, model, {
    local_files_only: true,
    dtype: "q8",
    session_options: { intraOpNumThreads: 3, interOpNumThreads: 1 },
  });
  try {
    if (task === "semantic") {
      if (!Array.isArray(data) || !data.length || data.length > 120)
        throw Error("Use 1–120 short queries");
      const fs = require("node:fs");
      const dir = path.join(__dirname, "..", "dist");
      const names = JSON.parse(
        fs.readFileSync(path.join(dir, "semantic.json"), "utf8"),
      );
      const bytes = fs.readFileSync(path.join(dir, "semantic.bin"));
      if (bytes.length !== names.length * 384)
        throw Error("Invalid library index");
      const vectors = new Int8Array(
        bytes.buffer,
        bytes.byteOffset,
        bytes.length,
      );
      const results = [];
      for (let start = 0; start < data.length; start += 12) {
        const queries = data
          .slice(start, start + 12)
          .map((s) => String(s).slice(0, 160));
        const { data: keys } = await pipe(queries, {
          pooling: "mean",
          normalize: true,
        });
        for (let i = 0; i < queries.length; i++) {
          const kBase = i * 384;
          const top = [];
          for (let n = 0; n < names.length; n++) {
            const vBase = n * 384;
            let dot = 0;
            for (let j = 0; j < 384; j++) dot += vectors[vBase + j] * keys[kBase + j];
            const score = dot / 330 + (names[n][1] ? 0.046 : 0);
            if (top.length === 64 && score <= top[63].score) continue;
            let pos = top.length;
            while (pos > 0 && score > top[pos - 1].score) pos--;
            top.splice(pos, 0, { id: names[n][0], score });
            if (top.length > 64) top.pop();
          }
          results.push(top.map((x) => x.id));
        }
      }
      return results;
    }
    if (task === "captions") {
      if (!data || !(data instanceof Float32Array || ArrayBuffer.isView(data) || typeof data === "string"))
        throw Error("Invalid audio data");
      const opts = {
        chunk_length_s: 25,
        stride_length_s: 4,
        return_timestamps: true,
        task: "transcribe",
      };
      if (typeof language === "string" && language && language !== "Detect")
        opts.language = language.toLowerCase();
      return (await pipe(data, opts)).chunks;
    }
    if (task === "script") {
      if (typeof data !== "string" || !data.trim())
        throw Error("Enter a topic first");
      const topic = data.trim().slice(0, 450);
      const generate = async (instruction) =>
        (
          await pipe(instruction + " " + topic, {
            max_new_tokens: 65,
            no_repeat_ngram_size: 3,
            num_beams: 2,
          })
        )[0].generated_text.trim();
      const intro = await generate("Explain in simple words:");
      const example = await generate("Give an everyday example of");
      const closing = await generate("Why should people learn about");
      const lines = [
        /^(how|what|why|where|when|who)\b/i.test(topic)
          ? topic.replace(/[?.!]+$/, "") + "?"
          : "What do we know about " + topic.replace(/[?.!]+$/, "") + "?",
        intro,
        example,
        closing,
      ];
      return [
        ...new Map(
          lines
            .filter(Boolean)
            .map((t) => [t.toLowerCase().replace(/[?.!]+$/, ""), t]),
        ).values(),
      ].join("\n");
    }
    if (
      typeof data !== "string" ||
      data.length > 40 * 1024 * 1024 ||
      !/^data:image\/(png|jpeg|webp);base64,/.test(data)
    )
      throw Error("Select a PNG, JPEG or WebP image");
    const image = await RawImage.fromBlob(
      new Blob([Buffer.from(data.split(",")[1], "base64")]),
    );
    if (task === "writing")
      return (await pipe(image, { max_new_tokens: 90 }))[0].generated_text;
    const [out] = await pipe(image);
    return (
      "data:image/png;base64," +
      (await out.toSharp().png().toBuffer()).toString("base64")
    );
  } finally {
    await pipe.dispose();
  }
}
module.exports = infer;
if (process.send)
  process.once("message", async (input) => {
    try {
      const result = await infer(input);
      try {
        process.send({ result }, () => process.exit(0));
      } catch {
        process.exit(0);
      }
    } catch (e) {
      try {
        process.send({ error: String(e?.message || e) }, () => process.exit(1));
      } catch {
        process.exit(1);
      }
    }
  });
