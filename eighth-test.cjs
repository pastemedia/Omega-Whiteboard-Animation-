const { _electron } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
async function run() {
  fs.mkdirSync("build", { recursive: true });
  const dir = fs.mkdtempSync(path.resolve("build/eight-"));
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
    await page.getByText("Saved views and shot presets").click();
    await page.getByLabel("View name").fill("Opening");
    await click("Bookmark");
    await click("Opening");
    await page.getByLabel("Shot preset").selectOption("Orbit");
    await page.getByLabel("Show camera path").check();
    await page.locator(".flight").waitFor();
    await page.locator(".tabs").getByText("Hand", { exact: true }).click();
    await page.getByText("Hand visibility during drawing").click();
    await click("Hide here");
    await page.getByLabel("Pen contact shadow").check();
    await page.screenshot({ path: dir + "/controls.png" });
    await app.evaluate(
      ({ dialog }, dir) =>
        (dialog.showSaveDialog = async () => ({
          filePath: dir + "/sheet.pdf",
        })),
      dir,
    );
    await click("Export");
    await click("Save storyboard PDF");
    await page.getByText("Storyboard saved", { exact: true }).first().waitFor();
    assert.ok(fs.statSync(dir + "/sheet.pdf").size > 1000);
    assert.deepEqual(errors, []);
    console.log("Offline default, modes, camera, hand cues and PDF passed");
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
