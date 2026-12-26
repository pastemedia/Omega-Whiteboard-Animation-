const path = require("node:path");
const { env, pipeline, RawImage } = require("@huggingface/transformers");
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.useFSCache = false;
env.localModelPath = path.join(__dirname, "weights") + path.sep;
const tasks = {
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
    if (task === "captions") {
      const opts = {
        chunk_length_s: 25,
        stride_length_s: 4,
        return_timestamps: true,
        task: "transcribe",
      };
      if (language && language !== "Detect")
        opts.language = language.toLowerCase();
      return (await pipe(data, opts)).chunks;
    }
    if (task === "script") {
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
    if (!/^data:image\/(png|jpeg|webp);base64,/.test(data))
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
      process.send({ result: await infer(input) }, () => process.exit(0));
    } catch (e) {
      process.send({ error: String(e.message) }, () => process.exit(1));
    }
  });
