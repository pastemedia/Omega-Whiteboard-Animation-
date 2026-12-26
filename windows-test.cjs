const { _electron } = require("playwright-core");
const assert = require("node:assert/strict");
const path = require("node:path"),
  fs = require("node:fs");
async function run() {
  const app = await _electron.launch({
    executablePath: process.env.INK_EXE,
    args: [
      "--user-data-dir=" + path.join(process.env.RUNNER_TEMP, "InkTrailTest"),
    ],
    timeout: 90000,
  });
  try {
    const page = await app.firstWindow({ timeout: 60000 });
    await page.context().setOffline(true);
    await page.getByRole("heading", { name: "Templates" }).waitFor();
    assert.equal(await app.evaluate(({ app }) => app.getVersion()), "3.0.0");
    await page
      .locator(".samples")
      .getByText("Big ideas", { exact: true })
      .click();
    await page.waitForFunction(
      () => document.querySelectorAll(".clip").length === 4,
    );
    await page.getByTitle("New board", { exact: true }).click();
    await page.getByTitle("Text", { exact: true }).click();
    await page.locator(".right textarea").fill("Windows test");
    await page.getByText("Recovery saved", { exact: true }).waitFor();
    const generated = await page.evaluate(() =>
      window.ink.offline("script", "How trees grow"),
    );
    assert.ok(generated.length > 12);
    console.log("Local script generation passed", generated.length);
    const voice = await page.evaluate(async () => {
      const data = await window.ink.offline(
        "voice",
        "Testing InkTrail offline narration",
      );
      return data.length;
    });
    assert.ok(voice > 100);
    console.log("Local Windows narration passed", voice);
    const dir = await app.evaluate(({ app }) => app.getPath("userData"));
    assert.ok(
      fs
        .readdirSync(path.join(dir, "recovery"))
        .some((f) => f.endsWith(".inktrail")),
    );
    console.log(
      "Installed Windows app opened offline, loaded artwork, edited text and wrote recovery data",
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
