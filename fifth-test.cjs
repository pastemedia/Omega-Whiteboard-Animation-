const { _electron } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const { rig } = require("./sketchbook.cjs");
const chain = { root: [0, 0], joint: [0, 20], end: [18, 20], side: "Right" };
for (const pt of [
  [24, 15],
  [-20, -20],
  [10, 10],
]) {
  const angles = rig.solve(chain, pt),
    [, tip] = rig.bend(
      chain.root,
      chain.joint,
      chain.end,
      angles,
      "Right",
      "Shoulder",
      "Elbow",
    );
  assert.ok(Math.hypot(tip[0] - pt[0], tip[1] - pt[1]) < 0.1);
}
async function run() {
  const dir = fs.mkdtempSync(path.resolve("build/five-"));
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
    page.setDefaultTimeout(120000);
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
    await page.getByLabel("Storyboard frame").selectOption("Tall");
    await page.getByLabel("Storyboard length").selectOption("15");
    await page.getByLabel("Search storyboards").fill("Loktak stories");
    await page.locator(".storyGrid button").click();
    await page.getByText("1080 × 1920", { exact: true }).first().waitFor();
    await page.waitForFunction(
      () => document.querySelectorAll(".clip").length === 8,
    );
    await page.keyboard.press("Control+k");
    await page.getByLabel("Theme").selectOption("Daylight");
    await click("Run local checks");
    await page.getByText(/MB available/).waitFor();
    await click("Close");
    await title("Studio");
    await page
      .getByLabel("Script draft")
      .fill("Find a tree. Draw a pencil. Visit a market.");
    await page.locator(".director summary").click();
    await click("Build storyboard");
    await page.waitForFunction(
      () => document.querySelectorAll(".clip").length === 14,
    );
    await title("Cast");
    await page.locator(".joints summary").click();
    await page.locator(".poseCanvas").scrollIntoViewIfNeeded();
    await page.screenshot({ path: dir + "/pose.png" });
    const target = await page
      .locator(".poseCanvas circle")
      .last()
      .boundingBox();
    await page.mouse.move(
      target.x + target.width / 2,
      target.y + target.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(target.x + 22, target.y - 14, { steps: 4 });
    await page.mouse.up();
    await page.getByText("Skeleton · 1 keys").waitFor();
    await page.getByLabel("Hold in right hand").selectOption("Book");
    await click("Add character");
    await page.screenshot({ path: dir + "/light.png" });
    await title("Text");
    await page.locator(".right textarea").fill("Me");
    await page.getByText("Record your handwriting").click();
    await page.locator(".pad").scrollIntoViewIfNeeded();
    const pad = await page.locator(".pad").boundingBox();
    await page.mouse.move(pad.x + 20, pad.y + 60);
    await page.mouse.down();
    for (let [x, y] of [
      [38, 20],
      [54, 67],
      [77, 13],
      [84, 82],
    ])
      await page.mouse.move(pad.x + x, pad.y + y, { steps: 5 });
    await page.mouse.up();
    await page.locator(".right").getByText("Record", { exact: true }).click();
    await click("Apply handwriting");
    await page.getByText("Stroke studio").click();
    await page.getByLabel("Medium").selectOption("Ink");
    await page.getByText("Recovery saved", { exact: true }).waitFor();
    await require("./output-test.cjs")(app, page, dir);
    assert.deepEqual(errors, []);
    console.log(
      "Offline studio, IK, handwriting, themes and tall storyboard passed",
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
