const { _electron } = require("playwright-core"),
  fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
async function test() {
  fs.mkdirSync("build", { recursive: true });
  const dir = fs.mkdtempSync(path.resolve("build/rig-"));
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
    const page = await app.firstWindow({ timeout: 120000 });
    const errors = [];
    page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
    page.on("dialog", async (d) => {
      errors.push("dialog: " + d.message());
      await d.dismiss();
    });
    const blocked = await app.evaluate(async ({ net }) => {
      try {
        await net.fetch("https://offline-check.invalid/");
        return false;
      } catch (err) {
        return String(err).includes("ERR_BLOCKED_BY_CLIENT");
      }
    });
    assert.ok(blocked, "Offline session must block network requests");
    console.log("Offline request filter passed");
    await page.context().setOffline(true);
    const src = require("esbuild").buildSync({
      stdin: {
        contents: 'export * from "./story-rig";export * from "./engine"',
        resolveDir: process.cwd(),
      },
      loader: { ".svg": "text" },
      bundle: true,
      write: false,
      format: "iife",
      globalName: "Proof",
    }).outputFiles[0].text;
    await page.evaluate(src + ";window.Proof=Proof;void 0");
    page.setDefaultTimeout(120000);
    const count = await page.evaluate(async () => {
      const { rig, storyRig, parse } = window.Proof;
      const rows = (await window.ink.catalog()).rows.filter((r) =>
        r.id.startsWith("story-cast-"),
      );
      const svgs = await window.ink.art(rows.map((r) => r.id));
      let handlesChecked = 0;
      for (const [i, source] of svgs.entries()) {
        const cfg = storyRig(source, rows[i].name),
          handles = [];
        const angles = {
          RightShoulder: -23,
          RightElbow: 34,
          LeftShoulder: 9,
          LeftElbow: -17,
          LeftKnee: 12,
          RightHip: 15,
          Head: 6,
        };
        const art = rig.character({ ...cfg, bones: angles, handles });
        if (
          handles.length !== 4 ||
          /NaN|undefined/.test(art) ||
          parse(art).paths.length !== cfg.cutout.parts.length
        )
          throw Error(rows[i].name + " geometry");
        for (const h of handles) {
          const { root, joint, end, leg, side, tip } = h;
          const [, solved] = rig.bend(
            root,
            joint,
            end,
            rig.solve(h, tip),
            side,
            leg ? "Hip" : "Shoulder",
            leg ? "Knee" : "Elbow",
          );
          if (!(Math.hypot(solved[0] - tip[0], solved[1] - tip[1]) < 0.5))
            throw Error(rows[i].name + " reach error");
          handlesChecked++;
        }
      }
      return handlesChecked;
    });
    assert.equal(count, 400);
    console.log("400 joint reach checks passed");
    await page
      .getByRole("button", { name: "New project", exact: true })
      .first()
      .click();
    await page.getByTitle("Cast", { exact: true }).click();
    await page
      .getByLabel("Story cast character")
      .selectOption("story-cast-001");
    await page.getByText(/^Skeleton ·/).click();
    const dots = page.locator(".poseCanvas circle");
    await dots.nth(3).waitFor();
    await page.getByLabel("Pose time").fill("50");
    await page.locator(".poseCanvas").scrollIntoViewIfNeeded();
    console.log("Skeleton visible");
    const pos = await dots.first().boundingBox();
    await page.mouse.move(pos.x + pos.width / 2, pos.y + pos.height / 2);
    await page.mouse.down();
    await page.mouse.move(pos.x - 16, pos.y - 30, { steps: 5 });
    await page.mouse.up();
    await page.getByText(/Skeleton · 3 keys/).waitFor();
    await page
      .getByRole("button", { name: "Add character", exact: true })
      .click();
    await page.locator(".clip").first().waitFor();
    assert.deepEqual(errors, []);
    console.log("Offline skeleton drag, key and insert passed");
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
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
