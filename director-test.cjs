const { _electron } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
async function run() {
  fs.mkdirSync("build", { recursive: true });
  const dir = fs.mkdtempSync(path.resolve("build/director9-"));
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

    page.setDefaultTimeout(90000);
    await click("New project");
    assert.equal((await page.evaluate(() => window.ink.about())).locked, true);
    page.setDefaultTimeout(60000);
    await title("Cast");
    await page.getByLabel("Profile name").fill("Sam");
    await page.getByLabel("Workwear").selectOption("Clinic");
    await page.getByLabel("Eyewear").selectOption("Square");
    await click("Save profile");
    await title("Studio");
    await page
      .getByLabel("Script draft")
      .fill("A doctor in a clinic. Test the water. Drink clean water.");
    await page.getByText("Script to storyboard").click();
    await page.getByLabel("Recurring presenter").selectOption({ label: "Sam" });
    await page.getByLabel("Follow script with timed camera").check();
    await page.getByLabel("Add timed script captions").check();
    await click("Build storyboard");
    await page.waitForFunction(
      () => document.querySelectorAll(".clip").length === 9,
    );
    const file = dir + "/sample.inktrail";
    await app.evaluate(({ dialog }, file) => {
      dialog.showSaveDialog = async () => ({ filePath: file });
      dialog.showOpenDialog = async () => ({ filePaths: [file] });
    }, file);
    await title("Save as (Ctrl+S)");
    for (let n = 0; n < 50 && !fs.existsSync(file); n++)
      await page.waitForTimeout(100);
    const { unzipSync, zipSync } = require("fflate");
    const files = unzipSync(fs.readFileSync(file));
    const p = JSON.parse(new TextDecoder().decode(files["board.json"]));
    assert.equal(p.captions.length, 3);
    assert.equal(p.cameraCues.length, 6);
    assert.equal(p.items.filter((i) => i.actor?.name === "Sam").length, 3);
    assert.ok(files["board.crc32"]);
    await title("New board");
    await title("Open project");
    await page.waitForFunction(
      () => document.querySelectorAll(".clip").length === 9,
    );
    console.log(
      "Saved and reopened three-shot presenter, captions and six timed keys",
    );
    files["board.json"][4] ^= 1;
    fs.writeFileSync(file, zipSync(files));
    await title("Open project");
    for (let n = 0; n < 30 && !errors.length; n++)
      await page.waitForTimeout(200);
    assert.match(errors[0], /checksum failed/);
    assert.equal(await page.locator(".clip").count(), 9);
    console.log("Damaged copy rejected without replacing current project");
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
