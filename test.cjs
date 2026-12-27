const { _electron: electron } = require("playwright-core");
(async () => {
  const tmp = require("node:fs").mkdtempSync(
    require("node:path").join(require("node:os").tmpdir(), "ink-smoke-"),
  );
  console.log(tmp);
  let app = await electron.launch({
    executablePath: process.env.ELECTRON || "/tmp/electron/electron",
    args: [
      "--no-sandbox",
      "--user-data-dir=" + tmp,
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      process.env.INK_APP || ".",
    ],
    timeout: 90000,
  });
  try {
    let page = await app.firstWindow({ timeout: 60000 });
    await page.context().setOffline(true);
    page.setDefaultTimeout(120000);
    page.on("pageerror", (e) => console.log("ERROR", e));
    page.on("dialog", async (d) => {
      console.log("DIALOG", d.message());
      await d.dismiss();
    });
    page.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 180));
    });
    await app.evaluate(({ dialog }) => {
      dialog.showMessageBoxSync = () => 1;
    });
    await page
      .locator(".samples")
      .getByText("Big ideas", { exact: true })
      .click();
    await page.locator(".hub").waitFor({ state: "hidden" });
    await page.waitForTimeout(2000);
    console.log((await page.locator("body").innerText()).slice(0, 500));
    await page.screenshot({ path: tmp + "/studio.png" });
    let assert = require("node:assert/strict");
    let click = (title) =>
      page.getByTitle(title, { exact: true }).first().click();
    let button = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    await app.evaluate(({ dialog }, tmp) => {
      dialog.showSaveDialog = async (_, opt) => ({
        filePath: opt.defaultPath.endsWith(".mp4")
          ? tmp + "/render.mp4"
          : tmp + "/board.inktrail",
      });
      dialog.showOpenDialog = async () => ({
        filePaths: [tmp + "/board.inktrail"],
      });
    }, tmp);
    assert.equal(await page.locator(".clip").count(), 4);
    console.log(
      "broken",
      await page.evaluate(
        () => [...document.images].filter((i) => !i.naturalWidth).length,
      ),
    );
    await click("Save as (Ctrl+S)");
    await page.waitForTimeout(1200);
    require("fs").copyFileSync(
      tmp + "/board.inktrail",
      tmp + "/sample.inktrail",
    );
    await click("Preview from start");
    await page.waitForTimeout(1100);
    await page.screenshot({ path: tmp + "/playing.png" });
    await click("Play or pause");
    await button("Edit this view");
    await click("New board");
    await page.getByPlaceholder("Search illustrations").fill("teacher");
    await page.locator(".tile").first().click();
    await click("Camera");
    await page.getByLabel("Pitch °").fill("22");
    await button("Set camera");
    await button("Save keyframe");
    await button("Record");
    await page.waitForTimeout(1200);
    await button("Stop recording");
    await page.waitForSelector(".wave", { timeout: 6000 });
    console.log("recorded");
    await click("Save as (Ctrl+S)");
    await page.waitForTimeout(500);
    await click("New board");
    await click("Open project");
    await page.waitForSelector(".wave");
    console.log("project reopened");
    await button("Export");
    await page.getByLabel("width", { exact: true }).fill("640");
    await page.getByLabel("height", { exact: true }).fill("360");
    await page.getByLabel("Try GPU encoding", { exact: false }).check();
    await button("Save MP4");
    await page.getByText("MP4 saved").waitFor({ timeout: 600000 });
    console.log("exported");
  } finally {
    await app
      .evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows()[0].destroy(),
      )
      .catch(() => {});
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
