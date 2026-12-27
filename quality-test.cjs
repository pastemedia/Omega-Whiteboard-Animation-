const { _electron } = require("playwright-core"),
  fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
async function test() {
  fs.mkdirSync("build", { recursive: true });
  const dir = fs.mkdtempSync(path.resolve("build/quality-"));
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
    await page.context().setOffline(true);
    const src = require("esbuild").buildSync({
      stdin: {
        contents:
          'export * from "./gap-review";export * from "./audio"; export * from "./hands"; export * from "./engine"; export * from "./fidelity";export * from "./motion"',
        resolveDir: process.cwd(),
      },
      loader: { ".svg": "text" },
      bundle: true,
      write: false,
      format: "iife",
      globalName: "Proof",
    }).outputFiles[0].text;
    await page.evaluate(src + ";window.Proof=Proof;void 0");

    page.setDefaultTimeout(240000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const result = await page.evaluate(async () => {
      const {
        Stage,
        home,
        create,
        scanBoard,
        cutIndex,
        holdThenCut,
        schedule,
        soften,
        buffers,
        mix,
      } = window.Proof;
      const svg =
        '<svg viewBox="0 0 200 200"><rect width="200" height="200" fill="#0088aa"/></svg>';
      const items = [0, 2200].map((x, i) =>
        create(
          "Example " + i,
          {
            svg,
            effect: "Instant",
            w: 580,
            h: 580,
            duration: 1,
            pause: 0,
            transition: i ? 0.5 : 0,
          },
          { ...home, x },
        ),
      );
      const board = {
        name: "Timing check",
        items,
        width: 1280,
        height: 720,
        hand: "Hidden",
        version: 2,
        fps: 24,
      };
      const scan = (p) =>
        scanBoard(p, 2.5, 24, new AbortController().signal, () => {});
      const periods = await scan(board);
      if (periods.length !== 1)
        throw Error("Bad gaps " + JSON.stringify(periods));
      const pos = cutIndex(board, schedule(items), periods[0]);
      if (
        pos !== 1 ||
        cutIndex(
          { ...board, independentCamera: true },
          schedule(items),
          periods[0],
        ) !== -1
      )
        throw Error("Invalid cut");
      const fixed = holdThenCut(items, pos);
      if (
        schedule(fixed)[1].draw !== schedule(items)[1].draw ||
        items[1].transition !== 0.5
      )
        throw Error("Timing changed");
      for (const paper of ["Blackboard", "Notebook", "Glassboard", "White"]) {
        if ((await scan({ ...board, items: fixed, paper })).length)
          throw Error("Unexpected gap " + paper);
      }
      const stage = new Stage();
      const thumb = (hideHand, hand) =>
        stage
          .render(
            {
              ...board,
              items: [{ ...items[0], effect: "Draw", hideHand }],
              hand,
            },
            home,
            0.3,
            480,
            270,
          )
          .toDataURL();
      if (
        thumb(true, "Marker") !== thumb(false, "Hidden") ||
        thumb(false, "Marker") === thumb(true, "Marker")
      )
        throw Error("Hidden hand mismatch");
      const run = async (hz, deEss, gate = false) => {
        const ctx = new OfflineAudioContext(2, 44100, 44100),
          src = ctx.createBuffer(2, 44100, 44100);
        for (let i = 0; i < 44100; i++)
          for (let k = 0; k < 2; k++)
            src.getChannelData(k)[i] =
              0.25 * Math.sin((i * hz * Math.PI * 2) / 44100) * (k ? 0.5 : 1);
        buffers.set("fixture", src);
        const original = src.getChannelData(0).slice();
        mix(
          ctx,
          {
            voice: {
              src: "fixture",
              length: 1,
              start: 0,
              volume: 1,
              trim: 0,
              deEss,
              gate,
            },
          },
          0,
        );
        const out = await ctx.startRendering();
        if (!original.every((v, i) => v === src.getChannelData(0)[i]))
          throw Error("Input modified");
        const rms = (k) =>
          Math.sqrt(
            out
              .getChannelData(k)
              .slice(4410)
              .reduce((a, b) => a + b * b, 0) / 39690,
          );
        if (!gate && Math.abs(rms(1) / rms(0) - 0.5) > 0.001)
          throw Error("Stereo mismatch");
        return rms(0);
      };
      const high = (await run(7500, 9)) / (await run(7500, 0)),
        low = (await run(440, 9)) / (await run(440, 0));
      if (!(high < 0.6 && low > 0.98 && (await run(440, 5, true)) > 0))
        throw Error("De-ess response " + high + " " + low);
      return { board, periods, high, low };
    });
    const { zipSync, strToU8 } = require("fflate");
    fs.writeFileSync(
      dir + "/sample.inktrail",
      zipSync({ "board.json": strToU8(JSON.stringify(result.board)) }),
    );
    console.log(
      "Frame, hand, timing and stereo tests passed",
      result.periods,
      result.high,
      result.low,
    );
    await app.evaluate(({ dialog }, dir) => {
      dialog.showOpenDialog = async () => ({
        filePaths: [dir + "/sample.inktrail"],
      });
    }, dir);
    const btn = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    await btn("New project");
    await page.getByTitle("Open project", { exact: true }).first().click();
    await page.locator(".clip").nth(1).waitFor();
    await btn("Export");
    await page.getByText("Check for blank frames", { exact: true }).click();
    await btn("Scan every frame");
    await btn("Hold then cut");
    await btn("Scan every frame");
    await page
      .getByText("No blank frames detected in this scan.", { exact: true })
      .waitFor();
    assert.deepEqual(errors, []);
    console.log("Export review and rescanning passed");
  } finally {
    await app
      .evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows().forEach((w) => w.destroy()),
      )
      .catch(() => {});
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
