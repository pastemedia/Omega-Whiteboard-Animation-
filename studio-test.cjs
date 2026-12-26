const { _electron: electron } = require("playwright-core");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
fs.mkdirSync("build/qa22", { recursive: true });
const profile = fs.mkdtempSync(path.resolve("build/qa22/session-"));
let app, page;
const title = (t) => page.getByTitle(t, { exact: true }).first().click();
const btn = (t) =>
  page.getByRole("button", { name: t, exact: true }).first().click();
const count = (n) =>
  page.waitForFunction(
    (n) => document.querySelectorAll(".clip").length === n,
    n,
  );
const name = async (n) => page.locator("input.project").fill(n);
async function launch() {
  app = await electron.launch({
    executablePath: process.env.ELECTRON || "/tmp/electron/electron",
    args: [
      "--no-sandbox",
      "--user-data-dir=" + profile,
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      process.env.INK_APP || ".",
    ],
    timeout: 90000,
  });
  page = await app.firstWindow({ timeout: 60000 });
  page.setDefaultTimeout(35000);
  page.on("dialog", async (d) => {
    console.log("dialog", d.message());
    await d.dismiss();
  });
  page.on("pageerror", (e) => console.log("ERROR", e.message));
  await page.context().setOffline(true);
  await app.evaluate(({ dialog, BrowserWindow }, dir) => {
    BrowserWindow.getAllWindows()[0].setSize(1060, 720);
    global.answer = 2;
    dialog.showMessageBoxSync = (_, opts) => {
      global.buttons = opts.buttons;
      return global.answer;
    };
    dialog.showSaveDialog = async () =>
      global.cancelSave
        ? { canceled: true }
        : { filePath: dir + "/review.inktrail" };
    dialog.showOpenDialog = async () => ({
      filePaths: [dir + "/review.inktrail"],
    });
  }, profile);
  await page.locator(".hub").waitFor();
}
async function answer(n, cancel = false) {
  await app.evaluate(
    (_, x) => {
      global.answer = x.n;
      global.cancelSave = x.cancel;
    },
    { n, cancel },
  );
}
async function run() {
  await launch();
  await page.screenshot({ path: "build/qa22/home.png" });
  await btn("Guided tutorial");
  await title("Text");
  await page.locator(".right textarea").fill("My first title");
  await name("Protected draft");
  await page.getByText("Recovery saved", { exact: true }).waitFor();
  for (let i = 0; i < 4; i++) await btn("Next");
  await btn("Finish");
  await page.screenshot({ path: "build/qa22/small.png" });
  assert.ok(
    await page.evaluate(() => {
      const n = document.querySelector("nav");
      return (
        n.scrollHeight <= n.clientHeight + 1 &&
        document.querySelector("header").scrollWidth <= innerWidth
      );
    }),
  );
  await title("New board");
  await page.waitForTimeout(500);
  assert.deepEqual(await app.evaluate(() => global.buttons), [
    "Save",
    "Discard",
    "Cancel",
  ]);
  await count(1);
  await answer(0, true);
  await title("Open project");
  await page.waitForTimeout(400);
  await count(1);
  await answer(1);
  await title("New board");
  await count(0);
  await page.waitForTimeout(1800);
  await title("Recovery history");
  await page
    .locator(".entry")
    .filter({ hasText: "Protected draft" })
    .first()
    .click();
  await count(1);
  assert.equal(
    await page.locator(".right textarea").inputValue(),
    "My first title",
  );
  console.log(
    "Tutorial, layout, cancel, cancelled Save As, discard and recovery passed",
  );
  await answer(0);
  await title("New board");
  await count(0);
  assert.ok(fs.existsSync(profile + "/review.inktrail"));
  await title("Project home");
  await page.locator(".entry").first().click();
  await count(1);
  await title("Project home");
  await page.getByText("Big ideas", { exact: true }).first().click();
  await count(4);
  const clip = page.locator(".clip").nth(1);
  await clip.focus();
  await page
    .locator(".clipHint")
    .filter({ hasText: /Flourish/ })
    .waitFor();
  await page.keyboard.press("Enter");
  let w = await clip.evaluate((n) => n.offsetWidth);
  await title("Zoom timeline in");
  assert.ok((await clip.evaluate((n) => n.offsetWidth)) > w);
  await title("Zoom timeline out");
  await page.screenshot({ path: "build/qa22/timeline.png" });
  for (const t of ["Classroom", "Lift-off"]) {
    await title("Project home");
    await page.locator(".samples").getByText(t, { exact: true }).click();
    await page.locator(".hub").waitFor({ state: "hidden" });
    console.log(t, await page.locator(".clip").count());
  }
  await name("Restart draft");
  await answer(2);
  await app.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0].close();
  });
  await page.waitForTimeout(800);
  assert.equal(page.isClosed(), false);
  await answer(1);
  const closed = app.waitForEvent("close", { timeout: 20000 });
  await app.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0].close();
  });
  await closed;
  console.log("Window close protected");
  await launch();
  await page.locator(".actions button").last().click();
  await page
    .locator(".entry")
    .filter({ hasText: "Restart draft" })
    .first()
    .click();
  await page.locator(".hub").waitFor({ state: "hidden" });
  assert.equal(
    await page.locator("input.project").inputValue(),
    "Restart draft",
  );
  console.log("Recovery across restart passed");
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (app && app.windows().length)
      await app
        .evaluate(({ BrowserWindow }) =>
          BrowserWindow.getAllWindows()[0].destroy(),
        )
        .catch(() => {});
  });
