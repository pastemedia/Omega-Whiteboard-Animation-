const { _electron } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
async function run() {
  const dir = fs.mkdtempSync(path.resolve("build/six-"));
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
    await title("Studio");
    const { zipSync, strToU8 } = require("fflate");
    const slide = (value) =>
      strToU8(
        '<root xmlns:a="urn:example"><a:p><a:r><a:t>' +
          value +
          "</a:t></a:r></a:p></root>",
      );
    await page
      .getByLabel("Import slide text or script")
      .setInputFiles({
        name: "sample.pptx",
        mimeType: "application/zip",
        buffer: Buffer.from(
          zipSync({
            "ppt/slides/slide10.xml": slide("Ten"),
            "ppt/slides/slide2.xml": slide("Two"),
          }),
        ),
      });
    await page.waitForFunction(
      () =>
        document.querySelector('[aria-label="Script draft"]').value ===
        "Two\nTen",
    );
    await title("Text");
    await page.getByText("Stroke studio").click();
    const medium = page.getByLabel("Medium");
    assert.equal(await medium.locator("option").count(), 18);
    for (const name of [
      "Crayon",
      "Pastel",
      "Highlighter",
      "Fineliner",
      "Calligraphy",
      "Charcoal",
    ])
      await medium.selectOption(name);
    await page.getByLabel("Slow at corners").check();
    await page.getByText("Vector nodes").click();
    const pt = page.locator(".pad circle").first();
    await pt.scrollIntoViewIfNeeded();
    const box = await pt.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 12, box.y + 11, { steps: 4 });
    await page.mouse.up();
    await click("Apply nodes");
    await title("Production desk");
    await page.getByLabel("Clip mask").selectOption("Oval");
    await page.getByTitle("Scrub timeline").fill("0.5");
    await page.getByPlaceholder("Marker name").fill("Start");
    await click("Mark time");
    await click("Split simple clip");
    assert.equal(await page.locator(".clip").count(), 2);
    await click("Rejoin adjacent parts");
    assert.equal(await page.locator(".clip").count(), 1);
    await page.screenshot({ path: dir + "/desk.png" });
    await click("Close desk");
    await click("Hand");
    await page.getByLabel("Hand type").selectOption("Petite round");
    await page
      .getByRole("combobox", { name: "Tool" })
      .selectOption("Steel Chisel");
    await page.getByText("Grip and custom hand").click();
    await page.getByLabel("Illustrated grip").selectOption("Firm");
    await click("Save hand preset");
    await click("Load hand preset");
    await click("Export");
    await page.getByLabel("width", { exact: true }).fill("320");
    await page.getByLabel("height", { exact: true }).fill("180");
    await page.getByText("Render queue · 0").click();
    await click("Queue current board");
    await page.getByText("Render queue · 1").waitFor();
    await page.reload();
    await click("New project");
    await click("Export");
    await page.getByText("Render queue · 1").click();
    await app.evaluate(({ dialog }, dir) => {
      dialog.showOpenDialog = async () => ({ filePaths: [dir] });
    }, dir);
    await click("Render queued boards");
    await page
      .getByText("Batch complete", { exact: true })
      .waitFor({ timeout: 100000 });
    const file = fs
      .readdirSync(dir, { recursive: true })
      .find((s) => s.endsWith(".mp4"));
    assert.ok(file && fs.statSync(path.join(dir, file)).size > 2000);
    await click("Export");
    await page.getByText("Render queue · 0").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "Media, nodes, desk, split, markers, hands, persistent queue and video passed",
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
