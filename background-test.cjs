const { _electron } = require("playwright-core"),
  fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { zipSync, unzipSync, strFromU8, strToU8 } = require("fflate");
async function run() {
  fs.mkdirSync("build", { recursive: true });
  const dir = fs.mkdtempSync(path.resolve("build/background-"));
  console.log(dir);
  const board = JSON.parse(
    strFromU8(unzipSync(fs.readFileSync("Big-Ideas.inktrail"))["board.json"]),
  );
  board.items = [
    { ...board.items[0], duration: 2.0, transition: 0, pause: 0 },
  ];
  Object.assign(board, {
    width: 320,
    height: 180,
    fps: 24,
    wristMode: "Expressive",
    profile: "Marker · Chisel down",
    arrival: "Swing",
    name: "Snapshot",
  });
  fs.writeFileSync(
    path.join(dir, "snap.inktrail"),
    zipSync({ "board.json": strToU8(JSON.stringify(board)) }),
  );
  const app = await _electron.launch({
    executablePath: process.env.INK_EXE || "/tmp/electron/electron",
    args: [
      "--user-data-dir=" + dir,
      ...(process.env.INK_EXE
        ? []
        : [
            "--no-sandbox",
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
            ".",
          ]),
    ],
    timeout: 120000,
  });
  try {
    const page = await app.firstWindow({ timeout: 120000 }),
      errors = [];
    page.setDefaultTimeout(180000);
    page.on("pageerror", (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    page.on("dialog", async (d) => {
      console.error(d.message());
      errors.push(d.message());
      await d.dismiss();
    });
    await page.context().setOffline(true);
    await app.evaluate(({ dialog }, dir) => {
      let n = 0;
      dialog.showOpenDialog = async () => ({
        filePaths: [dir + "/snap.inktrail"],
      });
      dialog.showSaveDialog = async () => ({
        filePath: dir + "/" + ++n + ".mp4",
      });
    }, dir);
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    await page.getByLabel("Search storyboards").fill("Start a school garden");
    await page.getByLabel("Animate previews").check();
    const card = page.locator(".storyGrid button").first();
    await card.focus();
    await card.locator("canvas").waitFor();
    const first = await card.locator("strong").innerText();
    await page.waitForFunction(
      (first) =>
        document.querySelector(".storyGrid button strong").textContent !==
        first,
      first,
    );
    console.log("Animated storyboard preview passed");
    await click("New project");
    await page.getByTitle("Open project", { exact: true }).first().click();
    await page.locator(".clip").first().waitFor();
    await click("Export");
    await click("Save MP4");
    await page.getByText("MP4 saved", { exact: true }).first().waitFor();
    console.log("Foreground exported");
    async function start() {
      await click("Export");
      await click("Render MP4 in background");
      await page.locator(".runningExport").click();
      await click("Pause");
      await click("Keep editing");
      await page.getByText(/Paused ·/).waitFor();
    }
    await start();
    await page.locator(".runningExport").click();
    await click("Cancel");
    await page.getByText("Export cancelled", { exact: true }).first().waitFor();
    assert.equal(fs.existsSync(dir + "/2.mp4"), false);
    console.log("Cancellation passed");
    await start();
    await page.locator(".right textarea").first().fill("Changed in editor");
    await page.locator(".runningExport").click();
    await click("Resume");
    await page.locator(".runningExport").waitFor({ state: "hidden" });
    assert.equal(
      await page.locator(".right textarea").first().inputValue(),
      "Changed in editor",
    );
    assert.deepEqual(errors, []);
    assert.ok(fs.statSync(dir + "/1.mp4").size > 500);
    assert.deepEqual(
      fs.readFileSync(dir + "/1.mp4"),
      fs.readFileSync(dir + "/3.mp4"),
    );
    assert.equal(
      await app.evaluate(
        ({ BrowserWindow }) => BrowserWindow.getAllWindows().length,
      ),
      1,
    );
    console.log(
      "Background pause, live edit, resume, byte equality and window cleanup passed",
    );
  } finally {
    await app
      .evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows().forEach((w) => w.destroy()),
      )
      .catch(() => {});
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {}
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
