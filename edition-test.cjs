const { _electron } = require("playwright-core"),
  fs = require("fs"),
  path = require("path"),
  assert = require("node:assert/strict");
const { unzipSync, strFromU8 } = require("fflate");
const root = fs.mkdtempSync(path.resolve("build/edition-"));
console.log(root);
(async () => {
  const app = await _electron.launch({
    executablePath: process.env.ELECTRON || "/tmp/electron/electron",
    args: [
      "--no-sandbox",
      "--user-data-dir=" + root,
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      process.env.INK_APP || ".",
    ],
    timeout: 90000,
  });
  let page,
    errors = [];
  try {
    page = await app.firstWindow({ timeout: 60000 });
    page.setDefaultTimeout(50000);
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.log("ERROR", e.message);
    });
    page.on("dialog", async (d) => {
      errors.push(d.message());
      console.log("dialog", d.message());
      await d.dismiss();
    });
    await page.context().setOffline(true);
    await app.evaluate(({ dialog }, root) => {
      dialog.showSaveDialog = async () => ({
        filePath: root + "/test.inktrail",
      });
      dialog.showOpenDialog = async () => ({ filePaths: [root] });
      dialog.showMessageBoxSync = () => 1;
    }, root);
    const title = (t) => page.getByTitle(t, { exact: true }).first().click();
    const btn = (n) =>
      page.getByRole("button", { name: n, exact: true }).first().click();
    const pic = (n) => page.screenshot({ path: root + "/" + n + ".png" });
    await btn("New project");
    await title("Cast");
    await page.getByLabel("Activity").selectOption({ label: "Walking" });
    await page.getByLabel("Woven sash").check();
    await btn("Save profile");
    await btn("Add character");
    await pic("character");
    await title("Text");
    await page.locator(".right textarea").fill("Studio");
    await btn("Edit drawing paths");
    await btn("Reverse stroke");
    await btn("Later");
    await pic("order");
    await btn("Apply paths");
    await btn("Edit drawing paths");
    await btn("Custom reveal");
    const pathBox = await page.locator(".pathStage svg").boundingBox();
    assert.ok(pathBox.width > 100);
    await page.mouse.move(pathBox.x + 3, pathBox.y + pathBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      pathBox.x + pathBox.width - 3,
      pathBox.y + pathBox.height / 2,
      { steps: 10 },
    );
    await page.mouse.up();
    await btn("Apply paths");
    await title("Scenes");
    await page.getByLabel("Surface").selectOption("Notebook");
    await page
      .locator(".layer button:first-child")
      .last()
      .click({ modifiers: ["Shift"] });
    await btn("Group");
    await btn("Ungroup");
    await btn("New scene");
    await title("Raise layer");
    await pic("scenes");
    await title("Camera");
    await btn("Copy view");
    await btn("Paste view");
    await btn("Hand");
    await page.getByLabel("Hand type").selectOption("Photo 2");
    await pic("hand");
    await title("Studio");
    await page.getByLabel("Script draft").fill("How plants grow");
    await btn("Draft a script");
    await page.waitForFunction(
      () => document.querySelector(".studioHost textarea").value.includes("?"),
      null,
      { timeout: 90000 },
    );
    await pic("script");
    console.log(
      "Cast, paths, layers, scenes, photo hands and offline script passed",
    );
    await title("Save as (Ctrl+S)");
    await page.getByText("Project saved", { exact: true }).waitFor();
    let file = root + "/test.inktrail";
    let project = JSON.parse(
      strFromU8(unzipSync(fs.readFileSync(file))["board.json"]),
    );
    assert.equal(project.items[0].actor.action, "Walking");
    assert.ok(project.items[1].route.length > 2);
    assert.equal(project.items.length, 3);
    assert.equal(project.paper, "Notebook");
    assert.equal(project.profile, "Photo 2");
    await title("Project home");
    await page.locator(".projectShot").waitFor();
    await title("Return to editor");
    const { zipSync, strToU8 } = require("fflate");
    project.width = 320;
    project.height = 180;
    project.fps = 24;
    for (let i of project.items) {
      i.duration = 0.35;
      i.pause = 0.05;
      i.transition = 0;
    }
    fs.writeFileSync(
      root + "/tiny.inktrail",
      zipSync({ "board.json": strToU8(JSON.stringify(project)) }),
    );
    fs.copyFileSync(root + "/tiny.inktrail", root + "/copy.inktrail");
    await btn("Export");
    await page
      .getByLabel("Batch render projects")
      .setInputFiles([root + "/tiny.inktrail", root + "/copy.inktrail"]);
    await page
      .getByText("Batch complete", { exact: true })
      .waitFor({ timeout: 180000 });
    const folder = fs.readdirSync(root).find((n) => n.startsWith("InkTrail-"));
    assert.equal(
      fs.readdirSync(path.join(root, folder)).filter((n) => n.endsWith(".mp4"))
        .length,
      2,
    );
    assert.deepEqual(errors, []);
    console.log("Saved attributes, thumbnail and two batch exports passed");
  } catch (e) {
    if (page)
      await page.screenshot({ path: root + "/failure.png" }).catch(() => {});
    throw e;
  } finally {
    await app
      .evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows()[0].destroy(),
      )
      .catch(() => {});
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
