const { _electron } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
async function run() {
  fs.mkdirSync("build", { recursive: true });
  const dir = fs.mkdtempSync(path.resolve("build/seven-"));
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
    await title("Text");
    await page.locator(".board").dblclick();
    await page.getByLabel("Edit on board").fill("Seventh edition");
    await page.keyboard.press("Enter");
    await page.getByText("Stroke studio").click();
    await page.getByLabel("Medium").selectOption("Dry brush");
    await page.getByLabel("Velocity and pressure response").check();
    await page.keyboard.press("Control+k");
    await page.getByText("Workspace tools", { exact: true }).click();
    await page.getByLabel("Rulers").check();
    await page.getByLabel("Float inspector").check();
    await page.getByLabel("Playback resolution").selectOption("Half");
    const pending = app.waitForEvent("window");
    await page
      .getByRole("button", { name: "Program monitor", exact: true })
      .last()
      .click();
    const second = await pending;
    await second.waitForFunction(
      () => document.querySelector("canvas")?.width > 50,
    );
    console.log("Program monitor streaming", await second.title());
    await second.close();
    await click("Close");
    await click("Dock");
    await page.locator(".topRule").waitFor();
    await page.screenshot({ path: dir + "/editor.png" });
    await click("Export");
    await page.getByLabel("width", { exact: true }).fill("320");
    await page.getByLabel("height", { exact: true }).fill("180");
    await page.getByText("Render queue · 0").click();
    await click("Queue current board");
    await page.getByText("Render queue · 1").waitFor();
    await app.evaluate(({ dialog }, dir) => {
      dialog.showOpenDialog = async () => ({ filePaths: [dir] });
    }, dir);
    await click("Render queued boards");
    await page.waitForFunction(
      () => document.querySelector("progress")?.value > 0.1,
    );
    await click("Cancel");
    await page.locator("progress").waitFor({ state: "detached" });
    assert.equal(
      fs.readdirSync(dir, { recursive: true }).filter((s) => s.endsWith(".mp4"))
        .length,
      0,
    );
    const n = await page.evaluate(async () => {
      const db = await new Promise((resolve) => {
        let r = indexedDB.open("inktrail-queue");
        r.onsuccess = () => resolve(r.result);
      });
      const tx = db.transaction("frames", "readwrite"),
        f = tx.objectStore("frames");
      const num = f.count();
      const request = f.openCursor();
      request.onsuccess = () => {
        const c = request.result;
        c.update({ ...c.value, blob: new Blob(["damaged frame"]) });
      };
      return await new Promise(
        (res) =>
          (tx.oncomplete = () => {
            db.close();
            res(num.result);
          }),
      );
    });
    assert.ok(n > 1 && n < 75);
    console.log("Cancelled at", n, "frames. Testing damaged cache");
    await page.reload();
    await click("New project");
    await click("Export");
    await page.getByText("Render queue · 1").click();
    await click("Render queued boards");
    await page.getByText(/· [1-9][0-9]* reused/).waitFor({ timeout: 90000 });
    await page
      .getByText("Batch complete", { exact: true })
      .waitFor({ timeout: 180000 });
    const file = fs
      .readdirSync(dir, { recursive: true })
      .find((s) => s.endsWith(".mp4"));
    assert.ok(file && fs.statSync(path.join(dir, file)).size > 2000);
    await click("Export");
    await page.getByText("Render queue · 0").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "Inline edit, monitor, workspace, interrupted job and frame verification passed",
      file,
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
