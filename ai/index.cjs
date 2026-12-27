// Compile descriptions with the same pinned, local CPU model used at runtime.
const fs = require("node:fs");
const { DatabaseSync } = require("node:sqlite");
const db = new DatabaseSync("dist/library.db", { readOnly: true });
const rows = db
  .prepare("select id,name,category,tags,style from art order by rowid")
  .all();
db.close();
const { env, pipeline } = require("@huggingface/transformers");
env.allowRemoteModels = false;
env.localModelPath = __dirname + "/weights/";
env.useFSCache = false;
async function compile() {
  const embed = await pipeline("feature-extraction", "all-MiniLM-L6-v2", {
    local_files_only: true,
    dtype: "q8",
    session_options: { intraOpNumThreads: 3, interOpNumThreads: 1 },
  });
  const cache = Buffer.alloc(rows.length * 384);
  try {
    for (let i = 0; i < rows.length; i += 32) {
      const texts = rows
        .slice(i, i + 32)
        .map(
          (r) => r.name + " " + r.category + " " + (r.tags || "").slice(0, 90),
        );
      const { data } = await embed(texts, { pooling: "mean", normalize: true });
      if (data.length !== texts.length * 384)
        throw Error("Unexpected embedding dimension");
      for (let k = 0; k < data.length; k++)
        cache.writeInt8(
          Math.max(-127, Math.min(127, Math.round(data[k] * 330))),
          i * 384 + k,
        );
      if (i % 1024 === 0) console.log("Indexed", i, rows.length);
    }
    fs.writeFileSync("dist/semantic.bin", cache);
    fs.writeFileSync(
      "dist/semantic.json",
      JSON.stringify(rows.map((r) => [r.id, r.style === "Sketch"])),
    );
  } finally {
    await embed.dispose();
  }
}
compile().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
