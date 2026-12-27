const { _electron } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
async function run() {
  fs.mkdirSync("build", { recursive: true });
  const dir = fs.mkdtempSync(path.resolve("build/nine-"));
  console.log(dir);
  const app = await _electron.launch({
    executablePath: process.env.ELECTRON || "/tmp/electron/electron",
    args: [
      "--no-sandbox",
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
    await title("Text");
    await page
      .getByLabel("Editing mode", { exact: true })
      .selectOption("Professional");
    const mode = page.getByLabel("Editing mode", { exact: true });
    await mode.selectOption("Simple");
    assert.equal(await page.getByTitle("Cast", { exact: true }).count(), 0);
    await mode.selectOption("Professional");
    await title("Camera");
    await page.getByText("Independent camera · 0 keys").click();
    await click("Save timed view");
    await page.getByLabel("Camera seconds").fill("1");
    await page.getByLabel("Cut to this view").check();
    await click("Save timed view");
    await click("1s · Cut");
    await page.getByLabel("Show safe zones").check();
    await page.locator(".safeZone").waitFor();
    await page.getByText("Saved views and shot presets").click();
    assert.ok(
      (await page.locator('[aria-label="Shot preset"] option').count()) >= 32,
    );
    await page.getByLabel("Shot preset").selectOption("Circle detail");
    await page.locator(".tabs").getByText("Hand", { exact: true }).click();
    await page.getByText("Illustrated hand sets").click();
    await title("Apply Artist hand");
    await page.screenshot({ path: dir + "/hands.png" });
    await app.evaluate(
      ({ dialog }, dir) =>
        (dialog.showSaveDialog = async (_, options) => ({
          filePath: dir + "/story." + options.defaultPath.split(".").at(-1),
        })),
      dir,
    );
    await click("Export");
    await page.getByText("Slides and editable artwork").click();
    await click("Save PowerPoint");
    await page.getByText("Storyboard saved", { exact: true }).first().waitFor();
    const { unzipSync } = require("fflate");
    const deck = unzipSync(fs.readFileSync(dir + "/story.pptx"));
    assert.ok(
      deck["ppt/slides/slide1.xml"] && deck["ppt/notesSlides/notesSlide1.xml"],
    );
    console.log("Camera cues, safe zones, hand sets, PowerPoint passed");
    await click("Export");
    await page.getByText("Slides and editable artwork").click();
    await click("Save SVG sources");
    await page
      .getByText("Vector sources saved", { exact: true })
      .first()
      .waitFor();
    assert.ok(unzipSync(fs.readFileSync(dir + "/story.zip"))["timeline.json"]);
    assert.deepEqual(errors, []);
    console.log("Vector source pack passed");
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
