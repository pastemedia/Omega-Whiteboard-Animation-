const { _electron: electron } = require("playwright-core");
(async () => {
  let app = await electron.launch({
    executablePath: process.env.ELECTRON || "/tmp/electron/electron",
    args: [
      "--no-sandbox",
      "--user-data-dir=/tmp/ink-speech-20",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      process.env.INK_APP||".",
    ],
    timeout: 90000,
  });
  try {
    let page = await app.firstWindow({ timeout: 60000 });
    page.setDefaultTimeout(45000);
    page.on("pageerror", (e) => console.log("ERROR", e));
    page.on("dialog", async (d) => {
      console.log("DIALOG", d.message());
      await d.dismiss();
    });
    page.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 180));
    });
    await app.evaluate(({dialog})=>{dialog.showMessageBoxSync=()=>1})
    await page.locator('.samples').getByText("Big ideas",{exact:true}).click()
    await page.locator('.hub').waitFor({state:"hidden"})
    await page.waitForTimeout(2000);
    console.log((await page.locator("body").innerText()).slice(0, 500));
    await page.screenshot({ path: "/tmp/speech.png" });
    let assert = require("node:assert/strict");
    let click = (title) =>
      page.getByTitle(title, { exact: true }).first().click();
    let button = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    await page.context().setOffline(true);
    await click("Audio");
    await page
      .getByLabel("Add audio tracks")
      .setInputFiles("/tmp/ink-voice.wav");
    await button("Auto captions · English");
    await page.getByText("Export SRT").waitFor({ timeout: 120000 });
    console.log(
      "captions",
      await page
        .locator(".left textarea")
        .evaluateAll((ns) => ns.map((n) => n.value)),
    );
  } finally {
    await app.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
