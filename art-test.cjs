const { _electron: electron } = require("playwright-core");
(async () => {
  let app = await electron.launch({
    executablePath: process.env.ELECTRON || "/tmp/electron/electron",
    args: [
      "--no-sandbox",
      "--user-data-dir=/tmp/ink-art-test",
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
    await page.screenshot({ path: "/tmp/initial-art.png" });
    let assert = require("node:assert/strict");
    let click = (title) =>
      page.getByTitle(title, { exact: true }).first().click();
    let button = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    await app.evaluate(({ dialog }) => {
      dialog.showSaveDialog = async (_, opt) => ({
        filePath: opt.defaultPath.endsWith(".mp4")
          ? "/tmp/lesson.mp4"
          : "/tmp/lesson.inktrail",
      });
      dialog.showOpenDialog = async () => ({
        filePaths: ["/tmp/lesson.inktrail"],
      });
    });
    assert.equal(await page.locator(".clip").count(), 4);
    await click("New board");
    await button("Scenes");
    await page.locator(".scenic img").first().click();
    await page.locator(".project").fill("Classroom lesson");
    await button("Hand");
    console.log(await page.locator(".right").innerText());
    const pick = (label, value) =>
      page.getByLabel(label).selectOption({ label: value });
    await pick("Hand type", "Older woman");
    await pick("Writing side", "Left");
    await pick("Sleeve", "Teal");
    await pick("Wrist", "Watch");
    await click("Tone 8");
    await page.screenshot({ path: "/tmp/classroom.png" });
    let handArt = require("esbuild").buildSync({
      entryPoints: ["hands.ts"],
      bundle: true,
      write: false,
      globalName: "Hands",
      format: "iife",
    }).outputFiles[0].text;
    await page.evaluate(handArt + ";window.Hands=Hands;void 0");
    const url = await page.evaluate(() => {
      let c = document.createElement("canvas");
      c.width = 1250;
      c.height = 520;
      let t = c.getContext("2d");
      t.fillStyle = "#fff";
      t.fillRect(0, 0, c.width, c.height);
      let { handTypes, tones, drawHand, cuffs } = window.Hands;
      handTypes.forEach((profile, i) => {
        let x = (i % 5) * 250,
          y = Math.floor(i / 5) * 260,
          side = i % 2 ? "Right" : "Left";
        t.fillStyle = "#253e4f";
        t.font = "bold 17px sans-serif";
        t.textAlign = "center";
        t.fillText(profile, x + 125, y + 235);
        drawHand(
          t,
          x + (side === "Right" ? 27 : 223),
          y + 87,
          {
            hand: ["Pen", "Pencil", "Marker"][i % 3],
            skin: tones[(i * 5 + 2) % 12],
            profile,
            side,
            sleeve: Object.keys(cuffs)[i % 7],
            accessory: ["None", "Watch", "Band"][i % 3],
            nails: i === 5 ? "Red" : "Natural",
          },
          0.94,
        );
      });
      return c.toDataURL();
    });
    require("fs").writeFileSync(
      "/tmp/hands.png",
      Buffer.from(url.split(",")[1], "base64"),
    );
    await click("Save as (Ctrl+S)");
    await page.waitForTimeout(500);
    await click("New board");
    await click("Open project");
    await button("Hand");
    console.log(await page.locator(".right").innerText());
    assert.equal(
      await page.getByLabel("Hand type").inputValue(),
      "Older woman",
    );
    assert.equal(await page.getByLabel("Writing side").inputValue(), "Left");
    console.log("Hand settings restored");
    require("fs").copyFileSync(
      "/tmp/lesson.inktrail",
      "/tmp/Classroom.inktrail",
    );
    await button("Export");
    await page.getByLabel("width", { exact: true }).fill("768");
    await page.getByLabel("height", { exact: true }).fill("432");
    await pick("FPS", "24");
    await button("Save MP4");
    await page.getByText("MP4 saved").waitFor({ timeout: 300000 });
    console.log("scene exported");
    await button("Actions");
    await page.getByText("Black-and-white sketches").click();
    await page.locator(".tile img").first().click();
    await click("Save as (Ctrl+S)");
    await page.waitForTimeout(500);
    let f = require("fflate"),
      p = JSON.parse(
        f.strFromU8(
          f.unzipSync(require("fs").readFileSync("/tmp/lesson.inktrail"))[
            "board.json"
          ],
        ),
      );
    assert.equal(p.items.length, 2);
    assert.ok(p.items[1].svg.includes("#161616"));
    console.log("Monochrome insertion passed");
  } finally {
    await app.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
