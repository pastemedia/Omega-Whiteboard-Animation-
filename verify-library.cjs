const { _electron: electron } = require("playwright-core");
(async () => {
  let app = await electron.launch({
    executablePath: process.env.ELECTRON || "/tmp/electron/electron",
    args: [
      "--no-sandbox",
      "--user-data-dir=/tmp/ink-check",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      process.env.INK_APP||".",
    ],
    timeout: 30000,
  });
  try {
    let page = await app.firstWindow({ timeout: 60000 });
    const src = require("esbuild").buildSync({
      entryPoints: ["engine.ts"],
      bundle: true,
      loader: { ".svg": "text" },
      format: "iife",
      globalName: "Engine",
      write: false,
    }).outputFiles[0].text;
    await page.evaluate(src + ";window.Engine=Engine;void 0");
    let check = await page.evaluate(async () => {
      const { rows } = await window.ink.catalog();
      let bad = [],
        paths = 0;
      for (let i = 0; i < rows.length; i += 100) {
        let group = rows.slice(i, i + 100);
        let svgs = await window.ink.art(group.map((r) => r.id));
        for (let [j, s] of svgs.entries())
          try {
            let g = window.Engine.parse(s);
            paths += g.paths.length;
          } catch (e) {
            bad.push([group[j].id, e.message]);
          }
      }
      return {
        total: rows.length,
        paths,
        bad: bad.length,
        examples: bad.slice(0, 20),
      };
    });
    console.log(check);
    if (check.bad) process.exitCode = 1;
  } finally {
    await app.close();
  }
})();
