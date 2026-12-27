const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
module.exports = async function outputs(app, page, dir) {
  await app.evaluate(({ dialog }, dir) => {
    dialog._saved = dialog.showSaveDialog;
    dialog.showSaveDialog = async (w, opts) => ({
      filePath: dir + "/" + opts.defaultPath,
    });
  }, dir);
  try {
    const results = await page.evaluate(async () => {
      const c = document.createElement("canvas");
      c.width = 320;
      c.height = 180;
      const ctx = c.getContext("2d"),
        encoders = [];
      for (const format of [
        "WebM",
        "GIF",
        "PNG",
        "MP4",
        "HEVC",
        "AV1",
        "ProRes",
      ]) {
        const ok = await window.ink.begin(
          "proof" + format,
          24,
          null,
          null,
          false,
          true,
          320,
          180,
          format,
          0,
        );
        encoders.push(ok);
        for (let i = 0; i < 12; i++) {
          ctx.clearRect(0, 0, 320, 180);
          ctx.fillStyle = "#007768";
          ctx.fillRect(20 + i * 6, 35, 88, 90);
          const blob = await new Promise((resolve) => c.toBlob(resolve));
          await window.ink.frame(new Uint8Array(await blob.arrayBuffer()));
        }
        await window.ink.finish(false);
      }
      return encoders;
    });
    for (const ext of [
      "WebM.webm",
      "GIF.gif",
      "MP4.mp4",
      "HEVC.mp4",
      "AV1.mp4",
      "ProRes.mov",
    ])
      assert.ok(fs.statSync(path.join(dir, "proof" + ext)).size > 120);
    assert.equal(fs.readdirSync(path.join(dir, "InkTrail frames")).length, 12);
    console.log("All render formats passed", results);
  } finally {
    await app.evaluate(({ dialog }) => {
      dialog.showSaveDialog = dialog._saved;
    });
  }
};
