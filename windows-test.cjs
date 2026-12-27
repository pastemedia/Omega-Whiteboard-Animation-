const { _electron } = require("playwright-core");
const assert = require("node:assert/strict");
const path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os");
async function run() {
  const userDataDir = fs.mkdtempSync(
    path.join(process.env.RUNNER_TEMP || os.tmpdir(), "InkTrailTest-"),
  );
  const errors = [];
  const app = await _electron.launch({
    executablePath: process.env.INK_EXE,
    args: ["--user-data-dir=" + userDataDir],
    timeout: 90000,
  });
  try {
    const page = await app.firstWindow({ timeout: 60000 });
    page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
    page.on("dialog", async (d) => {
      errors.push("dialog: " + d.message());
      await d.dismiss();
    });
    await page.context().setOffline(true);
    await page.getByRole("heading", { name: "Templates" }).waitFor();
    assert.equal((await page.evaluate(() => window.ink.about())).locked, true);
    assert.equal(await app.evaluate(({ app }) => app.getVersion()), "12.0.3");
    const count = await page.evaluate(async () => {
      const { rows } = await window.ink.catalog();
      const cast = rows.filter((row) => row.id.startsWith("story-cast-"));
      const originals = await window.ink.art(cast.map((row) => row.id));
      return originals.filter((svg) => svg.includes('viewBox="0 0 400 500"')).length;
    });
    assert.equal(count, 100);
    console.log("All 100 Story cast SVGs loaded offline");
    const sceneCount = await page.evaluate(async () => {
      const ids = (await window.ink.search("Semiflat")).filter(id=>id.startsWith("semiflat-"));
      const svgs = await window.ink.art(ids);
      return svgs.filter(svg=>svg.includes('viewBox="0 0 640 400"') && !svg.includes("<text")).length;
    });
    assert.equal(sceneCount, 100);
    console.log("All 100 semi-flat scenes loaded offline");
    assert.equal(await page.locator(".storyGrid button").count(), 270);
    await page.getByLabel("Search storyboards").fill("Water cycle");
    assert.equal(await page.locator(".storyGrid button").count(), 1);
    await page
      .locator(".samples")
      .getByText("Big ideas", { exact: true })
      .click();
    await page.waitForFunction(
      () => document.querySelectorAll(".clip").length === 4,
    );
    await page.getByTitle("New board", { exact: true }).click();
    await page.getByTitle("Text", { exact: true }).click();
    await page
      .getByLabel("Editing mode", { exact: true })
      .selectOption("Simple");
    await page
      .getByLabel("Editing mode", { exact: true })
      .selectOption("Studio");
    await page.locator(".right textarea").fill("Windows test");
    await page.locator(".right textarea").fill("ꯃꯅꯤꯄꯨꯔ");
    await page
      .getByLabel("Typeface")
      .selectOption({ label: "Noto Sans Meetei Mayek" });
    await page.getByText("Trace handwriting", { exact: true }).click();
    await page.getByText("Edit drawing paths", { exact: true }).waitFor();
    await page.getByText("Edit drawing paths", { exact: true }).click();
    await page.getByLabel("Keep this stroke in place during planning").check();
    await page.getByLabel("Show pen travel").check();
    await page
      .getByRole("button", { name: "Plan strokes", exact: true })
      .click();
    assert.ok(
      await page
        .getByLabel("Keep this stroke in place during planning")
        .isChecked(),
    );
    await page
      .locator(".pathGrid")
      .locator("..")
      .getByRole("button", { name: "Cancel", exact: true })
      .click();
    console.log("Protected path editor passed");
    await page.getByText("Stroke studio").click();
    await page.getByLabel("Medium").selectOption("Calligraphy");
    await page.getByTitle("Production desk", { exact: true }).click();
    await page.getByLabel("Clip mask").selectOption("Diamond");
    await page.getByRole("button", { name: "Close desk" }).click();
    await page.getByText("Recovery saved", { exact: true }).waitFor();
    if (process.env.INK_MODEL_PACK) {
      await app.evaluate(({ dialog }, folder) => {
        dialog.showOpenDialog = async () => ({ filePaths: [folder] });
      }, process.env.INK_MODEL_PACK);
      assert.equal(
        await page.evaluate(() => window.ink.modelPack()),
        "Offline models installed",
      );
    }
    const matches = await page.evaluate(() =>
      window.ink.offline("semantic", [
        "teacher explains a lesson to children",
        "doctor in a clinic",
      ]),
    );
    assert.ok(
      matches.length === 2 &&
        matches[0].length > 0 &&
        matches[0][0] !== matches[1][0],
    );
    console.log(
      "Offline semantic model passed",
      matches.map((a) => a[0]),
    );
    const generated = await page.evaluate(() =>
      window.ink.offline("script", "How trees grow"),
    );
    assert.ok(generated.length > 12);
    console.log("Local script generation passed", generated.length);
    const voice = await page.evaluate(async () => {
      const speakers = await window.ink.offline("voices");
      if (!speakers.length) throw Error("No installed voice");
      const data = await window.ink.offline(
        "voice",
        "Testing InkTrail offline narration",
        { name: speakers[0], rate: -1 },
      );
      const start = performance.now();
      const cues = await window.ink.lips(data);
      return {
        size: data.length,
        visemes: [...new Set(cues.map((c) => c.value))],
        analysisMs: Math.round(performance.now() - start),
      };
    });
    assert.ok(voice.size > 100 && voice.visemes.length >= 2);
    console.log("Local Windows narration passed", voice);
    const dir = await app.evaluate(({ app }) => app.getPath("userData"));
    const slidesFile = path.join(dir, "Windows-review.pptx");
    await app.evaluate(({ dialog }, file) => {
      dialog.showSaveDialog = async () => ({ filePath: file });
    }, slidesFile);
    await page.getByRole("button", { name: "Export", exact: true }).click();
    await page.getByText("Slides and editable artwork").click();
    await page.getByRole("button", { name: "Save PowerPoint" }).click();
    await page.getByText("Storyboard saved", { exact: true }).first().waitFor();
    const files = require("fflate").unzipSync(fs.readFileSync(slidesFile));
    assert.ok(
      files["ppt/slides/slide1.xml"] &&
        files["ppt/notesSlides/notesSlide1.xml"],
    );
    console.log("Offline PowerPoint passed");
    const book = path.join(dir, "Review-" + Date.now() + ".html");
    await app.evaluate(({ dialog }, file) => {
      dialog.showSaveDialog = async () => ({ filePath: file });
    }, book);
    await page.getByRole("button", { name: "Export", exact: true }).click();
    await page.getByText("Slides and editable artwork").click();
    await page
      .getByRole("button", { name: "Save offline HTML storyboard" })
      .click();
    await page.locator(".dialog").waitFor({ state: "hidden" });
    assert.ok(fs.readFileSync(book, "utf8").includes("data:image/png;base64,"));
    console.log("Offline HTML passed");
    const editorial = path.join(dir, "Proof-" + Date.now() + ".zip");
    await app.evaluate(({ dialog }, file) => {
      dialog.showSaveDialog = async () => ({ filePath: file });
    }, editorial);
    await page.getByRole("button", { name: "Export", exact: true }).click();
    await page.getByText("Slides and editable artwork").click();
    await page.getByRole("button", { name: "Save OTIO storyboard" }).click();
    await page.locator(".dialog").waitFor({ state: "hidden" });
    const assets = require("fflate").unzipSync(fs.readFileSync(editorial));
    assert.ok(assets["shot-0001.png"].length > 200);
    assert.equal(
      JSON.parse(new TextDecoder().decode(assets["story.otio"])).OTIO_SCHEMA,
      "Timeline.1",
    );
    console.log("Offline OTIO passed");
    await require("./output-test.cjs")(
      app,
      page,
      fs.mkdtempSync(path.join(dir, "proof-")),
    );
    assert.ok(
      fs
        .readdirSync(path.join(dir, "recovery"))
        .some((f) => f.endsWith(".inktrail")),
    );
    assert.deepEqual(errors, []);
    console.log(
      "Installed Windows app opened offline, loaded artwork, edited text and wrote recovery data",
    );
  } finally {
    await app
      .evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows().forEach((w) => w.destroy()),
      )
      .catch(() => {});
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {}
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
