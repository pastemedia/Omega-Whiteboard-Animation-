const { _electron } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
async function run() {
  fs.mkdirSync("build", { recursive: true });
  const dir = fs.mkdtempSync(path.resolve("build/ten-"));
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

    page.setDefaultTimeout(110000);
    await click("New project");
    assert.equal((await page.evaluate(() => window.ink.about())).locked, true);
    page.setDefaultTimeout(110000);
    await title("Text");
    await page
      .getByLabel("Editing mode", { exact: true })
      .selectOption("Professional");
    const mode = page.getByLabel("Editing mode", { exact: true });
    await mode.selectOption("Simple");
    assert.equal(await page.getByTitle("Cast", { exact: true }).count(), 0);
    await mode.selectOption("Professional");
    await title("Workspace and handbook");
    await page.getByText("Saved workspaces · 0").click();
    await page.getByLabel("Workspace name").fill("Teacher setup");
    await click("Save layout");
    await click("Teacher setup");
    await page
      .getByRole("dialog")
      .getByText("Close", { exact: true })
      .first()
      .click();
    await title("Audio");
    await page.getByLabel("Normalize exported mix").check();
    await page.getByLabel("Export loudness").selectOption("-16");
    await title("Camera");
    await page.getByText("Independent camera · 0 keys").click();
    await page.getByLabel("Camera easing").selectOption("Bézier");
    await page.locator(".curve10 svg").waitFor();
    await click("Save timed view");
    await page.getByLabel("Camera seconds").fill("1");
    await page.getByLabel("Cut to this view").check();
    await click("Save timed view");
    assert.equal(await page.locator(".route10 circle").count(), 2);
    await page.getByLabel("Camera seconds").fill("1.5");
    await page.getByTitle("Copy view to entered time").first().click();
    assert.equal(await page.locator(".route10 circle").count(), 3);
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
    await click("Save offline HTML storyboard");
    await page.getByText("Storyboard saved", { exact: true }).first().waitFor();
    const book = fs.readFileSync(dir + "/story.html", "utf8");
    assert.match(book, /data:image\/png;base64,/);
    assert.ok(!book.includes("<script"));
    assert.deepEqual(errors, []);
    console.log(
      "Workspace, LUFS selection, Bézier, key duplication and offline HTML passed",
    );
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
