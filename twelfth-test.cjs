const { _electron } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
async function run() {
  fs.mkdirSync("build", { recursive: true });
  const dir = fs.mkdtempSync(path.resolve("build/twelve-"));
  console.log(dir);
  const app = await _electron.launch({
    executablePath: process.env.ELECTRON || "/tmp/electron/electron",
    args: [
      "--no-sandbox",
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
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
    page.on("pageerror", (e) => {
      console.error(e);
      errors.push(e.message);
    });
    page.on("dialog", async (d) => {
      console.error(d.message());
      errors.push(d.message());
      await d.dismiss();
    });
    await page.context().setOffline(true);
    const click = (t) =>
      page.getByRole("button", { name: t, exact: true }).first().click();
    const title = (t) => page.getByTitle(t, { exact: true }).first().click();

    page.setDefaultTimeout(240000);
    await click("New project");
    assert.equal((await page.evaluate(() => window.ink.about())).locked, true);
    page.setDefaultTimeout(240000);
    console.log("Project opened");
    await page.getByText("Artwork sets", { exact: true }).click();
    await page.getByLabel("New artwork set").fill("Classroom");
    await click("Create set");
    await page
      .locator(".tile[draggable=true]")
      .first()
      .click({ modifiers: ["Shift"] });
    await click("View set");
    await page.waitForFunction(
      () => document.querySelectorAll(".tile").length === 1,
    );
    console.log("Artwork sets passed");
    await page.locator(".tile[draggable=true]").first().click();
    await click("Edit drawing paths");
    await page.getByLabel("Keep this stroke in place during planning").check();
    await page.getByLabel("Show pen travel").check();
    await click("Play sequence");
    await page.waitForTimeout(400);
    if (await page.getByText("Pause sequence").count())
      await click("Pause sequence");
    await click("Plan strokes");
    await page.getByLabel("Stroke speed").fill("2");
    await page.getByLabel("Show through selected stroke").check();
    await click("Apply paths");
    await click("Edit drawing paths");
    assert.ok(
      await page
        .getByLabel("Keep this stroke in place during planning")
        .isChecked(),
    );
    await click("Restore original");
    assert.ok(
      !(await page
        .getByLabel("Keep this stroke in place during planning")
        .isChecked()),
    );
    await page
      .locator(".pathGrid")
      .locator("..")
      .getByRole("button", { name: "Cancel", exact: true })
      .click();

    await page.locator(".tabs").getByText("Hand", { exact: true }).click();
    await page.getByLabel("Wrist motion").selectOption("Edge aware");
    await page.getByLabel("Hand entrance").selectOption("Slide");
    await page.getByText("Hand for this drawing", { exact: true }).click();
    await click("Pin current hand");
    await page.getByLabel("Hand type").selectOption("Photo 2");
    console.log("Paths, hand settings passed");
    await title("Camera");
    await page.getByText("Independent camera · 0 keys").click();
    await click("Save timed view");
    await page.getByLabel("Camera seconds").fill("1");
    await click("Save timed view");
    const box = await page.locator(".route10 circle").last().boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 40, box.y + 15, { steps: 4 });
    await page.mouse.up();
    await page.getByLabel("Show camera path").check();
    const handle = page.locator(".cues12 circle").first();
    await handle.waitFor();
    const h = await handle.boundingBox();
    await page.mouse.move(h.x + 12, h.y + 12);
    await page.mouse.down();
    await page.mouse.move(h.x - 60, h.y + 50, { steps: 5 });
    await page.mouse.up();
    await page.waitForFunction(
      (x) =>
        document.querySelector(".cues12 circle").getBoundingClientRect().x <
        x - 40,
      h.x,
    );
    console.log("Camera handles passed");
    await title("Audio");
    await page.getByLabel("Capture processing").selectOption("Speech");
    await page.getByLabel("Microphone input").selectOption({ index: 0 });
    await page.getByLabel("Recording countdown").selectOption("3");
    await click("Record narration");
    await page.locator(".meter11 meter").waitFor();
    await page
      .locator(".left")
      .getByRole("button", { name: /Cancel/ })
      .first()
      .click();
    await page.getByLabel("Recording countdown").selectOption("0");
    await click("Record narration");
    await page.locator(".meter11 meter").waitFor();
    await page.waitForTimeout(900);
    await click("Stop recording");
    await page.locator(".wave").first().waitFor();
    await app.evaluate(({ dialog }, dir) => {
      dialog.showSaveDialog = async (_, opt) => ({
        filePath:
          dir +
          (opt.defaultPath.endsWith(".zip") ? "/out.zip" : "/board.inktrail"),
      });
    }, dir);
    await title("Save as (Ctrl+S)");
    const { unzipSync, strFromU8 } = require("fflate");
    for (let i = 0; i < 60 && !fs.existsSync(dir + "/board.inktrail"); i++)
      await page.waitForTimeout(250);
    const project = JSON.parse(
      strFromU8(
        unzipSync(fs.readFileSync(dir + "/board.inktrail"))["board.json"],
      ),
    );
    assert.equal(project.items[0].penStyle.arrival, "Slide");
    assert.equal(project.items[0].penStyle.wristMode, "Edge aware");
    assert.match(project.items[0].svg, /data-fixed="1"/);
    assert.ok(project.items[0].pathSource);
    assert.notEqual(project.items[0].penStyle.profile, project.profile);
    assert.match(project.items[0].svg, /data-speed="2"/);
    assert.notEqual(project.cameraCues[0].cam.x, project.cameraCues[1].cam.x);
    await click("Export");
    await page.getByText("Slides and editable artwork").click();
    await click("Save OTIO storyboard");
    await page.locator(".dialog").waitFor({ state: "hidden" });
    const files = unzipSync(fs.readFileSync(dir + "/out.zip"));
    assert.ok(
      files["shot-0001.png"].length > 800 && files["mix.wav"].length > 100,
    );
    const cut = JSON.parse(strFromU8(files["story.otio"]));
    assert.equal(cut.tracks.children[0].kind, "Audio");
    console.log(
      "Path planner, clip hand, camera drag, recording countdown, stereo OTIO passed",
    );
    await title("Studio");
    await page.getByLabel("Script draft").fill("Learn at school. Read a book.");
    await page.getByText("Script to storyboard").click();
    await page.getByLabel("Match scenes by meaning").check();
    await click("Review artwork suggestions");
    const pick = page.locator(".choices11 button").first();
    await pick.click();
    assert.equal(await pick.getAttribute("aria-pressed"), "true");
    await click("Build storyboard");
    await page.waitForFunction(
      () => document.querySelectorAll(".clip").length >= 5,
    );
    assert.deepEqual(errors, []);
    console.log("Reviewed offline suggestions and built storyboard");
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
