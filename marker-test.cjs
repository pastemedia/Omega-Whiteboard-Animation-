const { _electron } = require("playwright-core"),
  fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
async function test() {
  fs.mkdirSync("build", { recursive: true });
  const dir = fs.mkdtempSync(path.resolve("build/markers-"));
  const app = await _electron.launch({
    executablePath: process.env.INK_EXE || "/tmp/electron/electron",
    args: [
      "--user-data-dir=" + dir,
      ...(process.env.INK_EXE
        ? []
        : [
            "--no-sandbox",
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
            ".",
          ]),
    ],
    timeout: 120000,
  });
  try {
    const page = await app.firstWindow({ timeout: 120000 });
    const errors = [];
    page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
    page.on("dialog", async (d) => {
      errors.push("dialog: " + d.message());
      await d.dismiss();
    });
    await page.context().setOffline(true);
    const src = require("esbuild").buildSync({
      stdin: {
        contents: 'export * from "./photo-grips"; export * from "./hands"',
        resolveDir: process.cwd(),
      },
      bundle: true,
      write: false,
      format: "iife",
      globalName: "Proof",
    }).outputFiles[0].text;
    await page.evaluate(src + ";window.Proof=Proof;void 0");
    const r = await page.evaluate(async () => {
      const { drawHand, loadGrip, photos, variants } = window.Proof,
        c = document.createElement("canvas");
      c.width = 1080;
      c.height = 1140;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#34747b";
      ctx.fillRect(0, 0, c.width, c.height);
      const tests = [];
      for (const [i, name] of [...photos, ...variants].entries()) {
        await loadGrip(name);
        const x = (i % 3) * 360 + 19,
          y = Math.floor(i / 3) * 285 + 155;
        ctx.fillStyle = "#ffdb7c";
        ctx.fillRect(x - 17, y - 1, 17, 3);
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - 19, y - 155, 360, 285);
        ctx.clip();
        drawHand(ctx, x, y, { profile: name, hand: "Marker" }, 0.87);
        ctx.restore();
        const a = ctx.getImageData(x - 1, y - 2, 6, 6).data;
        tests.push([
          name,
          Array.from(a).filter((v, j) => j % 4 === 1 && v < 95).length,
        ]);
      }
      return { tests, png: c.toDataURL() };
    });
    fs.writeFileSync(
      dir + "/proof.png",
      Buffer.from(r.png.split(",")[1], "base64"),
    );
    console.log(dir, r.tests);
    assert.equal(r.tests.length, 12);
    assert.ok(r.tests.every(([, count]) => count > 0));
    assert.deepEqual(errors, []);
  } finally {
    await app
      .evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows().forEach((w) => w.destroy()),
      )
      .catch(() => {});
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {}
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
