const { _electron } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
async function run() {
  fs.mkdirSync("build", { recursive: true });
  const dir = fs.mkdtempSync(path.resolve("build/production-"));
  console.log(dir);
  const app = await _electron.launch({
    executablePath: process.env.ELECTRON || "/tmp/electron/electron",
    args: [
      "--no-sandbox",
      "--offline",
      "--user-data-dir=" + dir,
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      ".",
    ],
  });
  try {
    const page = await app.firstWindow();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("dialog", async (d) => {
      console.error(d.message());
      errors.push(d.message());
      await d.dismiss();
    });
    await page.context().setOffline(true);
    const click = (t) =>
      page.getByRole("button", { name: t, exact: true }).first().click();
    const title = (t) => page.getByTitle(t, { exact: true }).first().click();

    page.setDefaultTimeout(35000);
    await click("New project");
    assert.equal((await page.evaluate(() => window.ink.about())).locked, true);
    page.setDefaultTimeout(60000);
    const { zipSync, strToU8 } = require("fflate");
    await page
      .getByPlaceholder("Search illustrations")
      .fill("teacher explaining a lesson to children");
    await click("Find related artwork · local AI");
    await page.getByText("Return to keywords").waitFor();
    assert.match(
      await page.locator(".tile").first().getAttribute("title"),
      /teacher|classroom|school/i,
    );
    await title("Studio");
    await page
      .getByLabel("Import slide text or script")
      .setInputFiles({
        name: "lesson.docx",
        mimeType: "application/zip",
        buffer: Buffer.from(
          zipSync({
            "word/document.xml": strToU8(
              '<w:document xmlns:w="urn:example"><w:p><w:r><w:t>Doctor at a clinic</w:t></w:r></w:p></w:document>',
            ),
          }),
        ),
      });
    await page.waitForFunction(
      () =>
        document.querySelector('[aria-label="Script draft"]').value ===
        "Doctor at a clinic",
    );
    await page.getByText("Script to storyboard").click();
    await page.getByLabel("Match scenes by meaning").check();
    await click("Build storyboard");
    await page.waitForFunction(
      () => document.querySelectorAll(".clip").length === 2,
    );
    console.log("Semantic search and document storyboard passed");
    await title("Cast");
    await page.getByText("Rig a layered SVG").click();
    await page
      .getByLabel("Load character SVG")
      .setInputFiles({
        name: "test.svg",
        mimeType: "image/svg+xml",
        buffer: Buffer.from(
          '<svg viewBox="0 0 200 200"><rect x="80" y="100" width="40" height="90" fill="#00ffaa"/><circle data-joint="Head" cx="100" cy="50" r="40" fill="#cc8833"/></svg>',
        ),
      });
    await page.getByLabel("Cutout joint").waitFor();
    await page.locator(".left .pad circle").first().waitFor();
    await click("Set joint pivot");
    await page.locator(".left .pad").click();
    await page.getByText("Motion presets").click();
    await page.getByLabel("Gesture preset").selectOption("0:2");
    await click("Add character");
    await title("Production desk");
    await page.getByTitle("Scrub timeline").fill("6.5");
    await click("Split animated clip");
    await page.waitForFunction(
      () => document.querySelectorAll(".clip").length === 4,
    );
    await click("Rejoin adjacent parts");
    await click("Close desk");
    await title("Audio");
    await page
      .getByLabel("Import SRT / VTT")
      .setInputFiles({
        name: "titles.vtt",
        mimeType: "text/vtt",
        buffer: Buffer.from(
          "WEBVTT\n\n00:01.100 --> 00:03.200 align:start\nCaption sample",
        ),
      });
    await app.evaluate(({ dialog }, dir) => {
      dialog.showSaveDialog = async () => ({ filePath: dir + "/test.vtt" });
    }, dir);
    await click("Export WebVTT");
    await page.waitForTimeout(600);
    assert.match(
      fs.readFileSync(dir + "/test.vtt", "utf8"),
      /^WEBVTT[\s\S]+00:00:01.100[\s\S]+Caption sample/,
    );
    console.log("Rig, split, rejoin, captions passed");
    const src = require("esbuild").buildSync({
      stdin: {
        contents:
          'export * from "./engine";export * from "./motion";export * from "./audio"',
        resolveDir: process.cwd(),
      },
      bundle: true,
      loader: { ".svg": "text" },
      format: "iife",
      globalName: "V",
      write: false,
    }).outputFiles[0].text;
    await page.evaluate(src + ";window.V=V;void 0");
    const results = await page.evaluate(async () => {
      const {
        create,
        cameraAt,
        home,
        pose,
        animated,
        parse,
        audio,
        buffers,
        wav,
      } = window.V;
      const sample = create("test", {
        duration: 4,
        keys: [{ f: 0.75, cam: { ...home, x: 100, y: 200, zoom: 180 } }],
        trackCamera: true,
        shake: 2,
      });
      sample.motion = [{ f: 1, pose: { ...pose(sample), x: 600 } }];
      const pieces = [
        { ...sample, duration: 1.4, pause: 0, outPoint: 0.35 },
        { ...sample, duration: 2.6, transition: 0, inPoint: 0.35 },
      ];
      let drift = 0;
      for (let t = 0; t < 4; t += 0.04) {
        const a = cameraAt([sample], t),
          b = cameraAt(pieces, t);
        drift = Math.max(drift, Math.abs(a.x - b.x), Math.abs(a.zoom - b.zoom));
      }
      const rgba = new Uint8Array(96 * 80 * 4).fill(255);
      for (let y = 10; y < 70; y++)
        for (let x = 32; x < 41; x++)
          rgba.fill(0, 4 * (x + 96 * y), 4 * (x + 96 * y) + 3);
      const svg = await window.ink.trace({
        rgba,
        width: 96,
        height: 80,
        options: { centre: true, dust: 1, threshold: 185, smooth: 1 },
      });
      const line = parse(svg);
      const buf = audio.createBuffer(1, 44100, 44100);
      for (let i = 0; i < 44100; i++)
        buf.getChannelData(0)[i] = 0.53 * Math.sin(i * 0.24);
      buffers.set("test", buf);
      const output = await wav(
        {
          voice: {
            src: "test",hum:50,
            volume: 1,
            trim: 0,
            length: 1,
            start: 0,
            fade: 0.05,
            bass: 2,
            midHz: 1200,
            midGain: -3,
            treble: -1,
            bandQ: 1.2,
            ratio: 3,
            limit: true,
          },
        },
        1,
      );
      return {
        drift,
        paths: line.paths.length,
        len: line.paths[0].len,
        bytes: output.length,
        signal: output.slice(5000, 10000).some((v) => v > 0),
      };
    });
    console.log(results);
    assert.ok(
      results.drift < 0.0001 &&
        results.paths === 1 &&
        results.len > 40 &&
        results.signal,
    );
    assert.deepEqual(errors, []);
  } finally {
    await app
      .evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows()[0].destroy(),
      )
      .catch(() => {});
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
