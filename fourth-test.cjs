const { _electron } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const { rig } = require("./sketchbook.cjs");
const pose = rig.pose(
  {
    poses: [
      { at: 0, bones: {} },
      { at: 1, bones: { RightElbow: 90 } },
    ],
  },
  0.5,
);
assert.equal(pose.RightElbow, 45);
const [a, b] = rig.bend(
  [0, 0],
  [10, 0],
  [20, 0],
  { RightShoulder: 90, RightElbow: -90 },
  "Right",
  "Shoulder",
  "Elbow",
);
assert.ok(
  Math.abs(a[0]) < 1e-8 &&
    Math.abs(b[0] - 10) < 1e-8 &&
    Math.abs(b[1] - 10) < 1e-8,
);
assert.equal(
  new Set(
    [..."XABCDEFGH"].map((viseme) =>
      rig.character({ ...rig.profile(0), mood: 0, viseme }, "Talking"),
    ),
  ).size,
  9,
);
async function test() {
  const dir = fs.mkdtempSync(path.resolve("build/v4-test-"));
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
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("dialog", async (d) => {
      errors.push(d.message());
      await d.dismiss();
    });
    await page.context().setOffline(true);
    await page.getByText("New project", { exact: true }).waitFor();
    assert.ok(
      (await page.locator(".storyGrid button").first().boundingBox()).height >
        120,
    );
    await page.screenshot({ path: dir + "/home.png" });
    await page.getByLabel("Search storyboards").fill("Water cycle");
    await page.locator(".storyGrid button").click();
    await page.waitForFunction(
      () => document.querySelectorAll(".clip").length === 12,
    );
    await page.screenshot({ path: dir + "/story.png" });
    await page.getByTitle("Cast", { exact: true }).click();
    await page.locator(".joints summary").click();
    await page.getByText("Key pose", { exact: true }).click();
    for (let [name, value] of [
      ["Pose time", 100],
      ["RightElbow", 40],
    ])
      await page.getByLabel(name, { exact: true }).evaluate((el, v) => {
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        ).set.call(el, v);
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }, value);
    await page.getByText("Skeleton · 2 keys").waitFor();
    await page.getByText("Add character", { exact: true }).click();
    await page.getByTitle("Text", { exact: true }).click();
    await page.locator(".right textarea").fill("ꯃꯅꯤꯄꯨꯔ");
    await page
      .getByLabel("Typeface")
      .selectOption({ label: "Noto Sans Meetei Mayek" });
    await page.getByText("Trace handwriting", { exact: true }).click();
    await page.getByText("Trace handwriting", { exact: true }).waitFor();
    await page.getByText("Edit drawing paths", { exact: true }).waitFor();
    await page.getByText("Recovery saved", { exact: true }).waitFor();
    await page.screenshot({ path: dir + "/script.png" });
    assert.deepEqual(errors, []);
    const src = require("esbuild").buildSync({
      stdin: {
        contents:
          'export * from "./engine";export * from "./lettering";export {compose} from "./templates"; export {rig} from "./sketchbook.cjs"',
        resolveDir: process.cwd(),
      },
      bundle: true,
      loader: { ".svg": "text" },
      format: "iife",
      globalName: "V",
      write: false,
    }).outputFiles[0].text;
    await page.evaluate(src + ";window.V=V;void 0");
    const topics = require("./blueprints.cjs");
    assert.equal(new Set(topics.map((t) => t.name)).size, 266);
    console.log(
      await page.evaluate(async (topics) => {
        const { compose, parse, Stage, scripts, handwriting, cameraAt } =
          window.V;
        let paths = 0,
          project;
        for (const t of topics) {
          project = await compose(t);
          for (const item of project.items)
            paths += parse(item.svg).paths.length;
        }
        const texts = [
          "مرحبا",
          "বাংলা",
          "नमस्ते",
          "ગુજરાતી",
          "ਪੰਜਾਬੀ",
          "ಕನ್ನಡ",
          "മലയാളം",
          "ꯃꯅꯤꯄꯨꯔ",
          "ଓଡ଼ିଆ",
          "தமிழ்",
          "తెలుగు",
          "สวัสดี",
        ];
        const strokes = [];
        for (const [i, font] of scripts.entries()) {
          const { svg } = await handwriting(texts[i], font);
          strokes.push(parse(svg).paths.length);
          if (!document.fonts.check('112px "' + font + '"')) throw Error(font);
        }
        const stage = new Stage();
        const cam = { x: 0, y: 0, pitch: 0, yaw: 0, roll: 0, zoom: 100 };
        const eye = window.V.create(
          "Presenter",
          {
            actor: {
              ...window.V.rig.profile(0),
              action: "Walking",
              target: "mark",
            },
            duration: 4,
            transition: 0,
          },
          cam,
        );
        const target = window.V.create(
          "Focus",
          { id: "mark", x: 150, svg: project.items[0].svg },
          cam,
        );
        stage.render(
          { ...project, items: [eye, target], hand: "Marker", autoSide: true },
          cam,
          1,
          640,
          360,
        );
        const start = performance.now();
        for (let i = 0; i < 90; i++) {
          const t = i * 0.23;
          const c = stage.render(
            { ...project, profile: "Adult", skin: "#f3bc90", hand: "Marker" },
            cameraAt(project.items, t),
            t,
            640,
            360,
          );
          c.getContext("2d").getImageData(0, 0, 1, 1);
        }
        return {
          paths,
          strokes,
          frames90ms: Math.round(performance.now() - start),
        };
      }, topics),
    );
    const demo =
      "build/v4/Rhubarb-Lip-Sync-1.14.0-Linux/extras/AdobeAfterEffects/demo/riddle.wav";
    if (fs.existsSync(demo)) {
      const cues = await page.evaluate(
        async (bytes) => window.ink.lips(Uint8Array.fromBase64(bytes)),
        fs.readFileSync(demo).toString("base64"),
      );
      assert.ok(new Set(cues.map((c) => c.value)).size >= 4);
      console.log("Lip cues", cues.length);
    }
    assert.deepEqual(errors, []);
  } finally {
    await app
      .evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows()[0].destroy(),
      )
      .catch(() => {});
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
