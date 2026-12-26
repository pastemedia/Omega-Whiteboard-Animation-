const { _electron: electron } = require("playwright-core");
(async () => {
  let app = await electron.launch({
    executablePath: process.env.ELECTRON || "/tmp/electron/electron",
    args: [
      "--no-sandbox",
      "--user-data-dir=/tmp/ink2-final",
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
    await page.screenshot({ path: "/tmp/initial2.png" });
    let assert = require("node:assert/strict");
    let click = (title) =>
      page.getByTitle(title, { exact: true }).first().click();
    let button = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    await page.context().setOffline(true);
    await app.evaluate(({ dialog }) => {
      dialog.showSaveDialog = async (_, opts) => ({
        filePath: "/tmp/ink-demo." + opts.defaultPath.split(".").pop(),
      });
      dialog.showOpenDialog = async () => ({
        filePaths: ["/tmp/ink-demo.omotion"],
      });
    });
    await click("New board");
    await click("Trace");
    await page
      .locator(".tracer input[type=file]")
      .first()
      .setInputFiles([
        "/tmp/ink-trace-test/drawing.png",
        "/tmp/ink-trace-test/Scenes.png",
      ]);
    await page.getByText("Trace 2 images").click();
    await page.getByText("Save all to My library").waitFor({ timeout: 60000 });
    console.log("trace", await page.locator(".tracer").innerText());
    await button("Save all to My library");
    await page.getByText("Add drawing").first().click();
    await page.getByLabel("Draw (s)").fill("0.8");
    await page.getByLabel("Pause (s)").fill("0.2");
    await click("Text");
    await page.locator(".right textarea").fill("Learning");
    await click("Move selected clip to a new track");
    await page.getByLabel("Draw (s)").fill("0.7");
    await page.getByLabel("Pause (s)").fill("0.2");
    await page.getByLabel("Easing").selectOption({ label: "Bézier" });
    await button("Save pose");
    await page.getByLabel("Pose position").fill("100");
    await page
      .locator(".right label")
      .filter({ hasText: /^Y$/ })
      .first()
      .locator("input")
      .fill("250");
    await button("Save pose");
    console.log("poses", await page.locator(".clips").count());
    await click("Audio");
    await page
      .getByLabel("Add audio tracks")
      .setInputFiles(["/tmp/ink-voice.wav", "/tmp/ink-voice.wav"]);
    await page.waitForFunction(
      () => document.querySelectorAll(".wave").length === 2,
    );
    await page.getByLabel("Enhance speech").first().check();
    for (let i = 0; i < 2; i++)
      await page.getByLabel("Length (s)").nth(i).fill("1");
    await page.screenshot({ path: "/tmp/ink2.png" });
    await button("Export");
    await page.getByLabel("width", { exact: true }).fill("640");
    await page.getByLabel("height", { exact: true }).fill("360");
    await page.getByLabel("FPS").selectOption({ label: "24" });
    await button("Export Omega Motion (.omotion)");
    await page.getByText("Omega project saved").waitFor({ timeout: 200000 });
    console.log("exported");
    await click("New board");
    await click("Open project");
    await page.waitForFunction(
      () => document.querySelectorAll(".clip").length === 2,
    );
    console.log("restored");
    await click("Import Omega Motion timeline");
    await page.waitForFunction(
      () => document.querySelectorAll(".clip").length === 1,
    );
    console.log("omega import", await page.locator(".wave").count());
  } finally {
    await app.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
