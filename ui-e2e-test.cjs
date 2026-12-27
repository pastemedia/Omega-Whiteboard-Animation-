const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const esbuild = require("esbuild");
const { chromium } = require("playwright-core");

const ROOT = __dirname;

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/snap/bin/chromium",
  ].filter(Boolean);
  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
  }
  throw new Error(
    "Chrome/Chromium binary not found. Checked: " + candidates.join(", "),
  );
}

function makeSilentWav(seconds = 1, sampleRate = 8000) {
  const numSamples = Math.floor(seconds * sampleRate);
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataSize, 40);
  return buf;
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ttf": "font/ttf",
  ".json": "application/json",
};

function startServer(appJs) {
  const html = fs.readFileSync(path.join(ROOT, "index.html"));
  const css = fs.readFileSync(path.join(ROOT, "style.css"));
  const server = http.createServer((req, res) => {
    const rawUrl = (req.url || "/").split("?")[0];
    if (rawUrl === "/" || rawUrl === "/index.html") {
      res.writeHead(200, { "Content-Type": MIME[".html"] });
      res.end(html);
      return;
    }
    if (rawUrl === "/style.css") {
      res.writeHead(200, { "Content-Type": MIME[".css"] });
      res.end(css);
      return;
    }
    if (rawUrl === "/app.js") {
      res.writeHead(200, { "Content-Type": MIME[".js"] });
      res.end(appJs);
      return;
    }
    if (rawUrl === "/vosk.js") {
      res.writeHead(200, { "Content-Type": MIME[".js"] });
      res.end("");
      return;
    }
    if (rawUrl.startsWith("/fonts/")) {
      const file = path.join(ROOT, rawUrl);
      if (file.startsWith(path.join(ROOT, "fonts")) && fs.existsSync(file)) {
        const ext = path.extname(file);
        res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
        res.end(fs.readFileSync(file));
        return;
      }
    }
    const assetName = rawUrl.replace(/^\/+/, "");
    if (/^[a-zA-Z0-9._-]+$/.test(assetName)) {
      const file = path.join(ROOT, "assets", assetName);
      if (fs.existsSync(file)) {
        const ext = path.extname(file);
        res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
        res.end(fs.readFileSync(file));
        return;
      }
    }
    if (rawUrl === "/favicon.ico") {
      res.writeHead(204);
      res.end();
      return;
    }
    console.warn("E2E server 404:", rawUrl);
    res.writeHead(404);
    res.end("Not found");
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function main() {
  const chromePath = findChrome();
  const buildResult = esbuild.buildSync({
    entryPoints: [path.join(ROOT, "studio.tsx")],
    bundle: true,
    format: "iife",
    loader: { ".svg": "text" },
    write: false,
  });
  const appJs = buildResult.outputFiles[0].contents;
  const { server, url } = await startServer(appJs);
  let browser;

  try {
    browser = await chromium.launch({
      executablePath: chromePath,
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--autoplay-policy=no-user-gesture-required",
      ],
    });
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();

    const errors = [];
    page.on("pageerror", (err) => errors.push("PAGEERROR: " + (err?.stack || err)));
    page.on("dialog", async (dialog) => {
      errors.push("DIALOG: " + dialog.type() + " " + dialog.message());
      await dialog.dismiss();
    });
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push("CONSOLE.ERROR: " + msg.text());
    });

    await page.addInitScript(() => {
      let savedPrefs = { theme: "Midnight" };
      const catalogRows = [
        { id: "line-teacher", name: "Teacher", style: "Line", category: "People" },
        { id: "line-bulb", name: "Lightbulb", style: "Line", category: "Ideas" },
        { id: "line-rocket", name: "Rocket", style: "Line", category: "Motion" },
        {
          id: "story-wave",
          name: "Maya · Wave",
          style: "Story",
          category: "Story cast - Gestures",
        },
      ];
      const svgFor = (id) =>
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" data-mock="${id}"><circle cx="60" cy="40" r="22" fill="none" stroke="#111827" stroke-width="4"/><path d="M25 105 C25 70, 95 70, 95 105" fill="none" stroke="#111827" stroke-width="4"/></svg>`;

      // NOTE: Intentionally omit `receive` so studio.tsx mounts <App /> instead of render-child mode.
      window.ink = {
        control() {},
        onProgress() {
          return () => {};
        },
        onClose() {
          return () => {};
        },
        async catalog() {
          return { startup: false, rows: catalogRows, prefs: { ...savedPrefs } };
        },
        async search(q) {
          const term = String(q || "").toLowerCase().trim();
          if (!term) return [];
          return catalogRows
            .filter(
              (r) =>
                r.name.toLowerCase().includes(term) ||
                r.category.toLowerCase().includes(term),
            )
            .map((r) => r.id);
        },
        async art(ids) {
          return (ids || []).map((id) =>
            catalogRows.some((r) => r.id === id) ? svgFor(id) : null,
          );
        },
        async prefs(next) {
          savedPrefs = { ...next };
          return true;
        },
        async projects() {
          return { recent: [], copies: [] };
        },
        async snapshot() {
          return true;
        },
        async confirmChange() {
          return true;
        },
        async closeEditor() {},
        async editorReady() {},
        async save() {
          return "/mock/project.inktrail";
        },
        async open() {
          return null;
        },
        async about() {
          return {
            version: "12.0.4",
            author: "SB Luwang",
            publisher: "Omega Offset Printers",
            automatic: false,
            locked: false,
            busy: false,
            ready: false,
            message: "Up to date",
          };
        },
        async autoUpdates() {
          return true;
        },
        async checkUpdates() {
          return true;
        },
        async installUpdate() {
          return true;
        },
        async modelPack() {
          return { installed: false, path: "" };
        },
        async diagnostics() {
          return { ok: true, ffmpeg: true, gpu: "mock" };
        },
        async diagnose() {
          return { ok: true };
        },
        async displays() {
          return [];
        },
        async fullscreen() {},
        async monitor() {},
        async offline() {
          return true;
        },
        async batch() {
          return { ok: true };
        },
        async writeAsset() {
          return true;
        },
        async trace() {
          return null;
        },
        async lips() {
          return [];
        },
        async cancelTrace() {},
        async english() {
          return [];
        },
        async renderBackground() {
          return { ok: true };
        },
        async begin() {
          return { ok: true };
        },
        async frame() {
          return true;
        },
        async finish() {
          return { ok: true };
        },
      };
    });

    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForSelector('.hub[role="dialog"][aria-modal="true"]', {
      timeout: 15000,
    });

    // Helper: read X/Y inspector inputs for the currently selected object
    const readXY = async () =>
      page.evaluate(() => {
        const readLabel = (txt) => {
          const labels = [...document.querySelectorAll("aside.right label")];
          const lbl = labels.find((l) => l.textContent.trim().startsWith(txt));
          const inp = lbl?.querySelector("input");
          return inp ? Number(inp.value) : NaN;
        };
        return { x: readLabel("X"), y: readLabel("Y") };
      });

    // -----------------------------------------------------------------------
    // Journey 1: Hub dialog, inert background, Guided tutorial, Ctrl+S, Escape
    // -----------------------------------------------------------------------
    {
      const inertState = await page.evaluate(() => ({
        header: document.querySelector("header")?.hasAttribute("inert") || false,
        section: document.querySelector("section")?.hasAttribute("inert") || false,
        footer: document.querySelector("footer")?.hasAttribute("inert") || false,
      }));
      assert.deepEqual(
        inertState,
        { header: true, section: true, footer: true },
        "Background landmarks must be inert while Hub modal is open",
      );

      await page.getByRole("button", { name: "Guided tutorial" }).click();
      await page.waitForSelector(".lesson");
      assert.ok(
        (await page.locator(".lesson").textContent()).includes("1 / 5"),
        "Guided tutorial should start at 1 / 5",
      );

      await page.keyboard.press("Control+s");
      await page.waitForTimeout(150);
      assert.ok(
        (await page.locator(".lesson").textContent()).includes("1 / 5"),
        "Ctrl+S must NOT skip guided tutorial step 1 / 5",
      );

      await page.locator('button[title="Project home"]').click();
      await page.waitForSelector('.hub[role="dialog"][aria-modal="true"]');
      await page.keyboard.press("Escape");
      await page.waitForTimeout(100);
      assert.equal(
        await page.locator('.hub[role="dialog"]').count(),
        0,
        "Escape should close Project Hub",
      );
      console.log("  ✓ Journey 1: Hub, inert background, tutorial, Ctrl+S, Escape");
    }

    // -----------------------------------------------------------------------
    // Journey 2: Library keyboard Enter insert, stagger, Personal SVG delete
    // -----------------------------------------------------------------------
    {
      await page.locator('aside.left .tile').first().waitFor({ timeout: 10000 });
      const firstTile = page.locator("aside.left .tile").first();
      await firstTile.focus();
      await page.keyboard.press("Enter");
      await page.waitForSelector("footer .clip");
      const xy1 = await readXY();
      assert.ok(Number.isFinite(xy1.x) && Number.isFinite(xy1.y), "First item has numeric X/Y");

      // Insert second item and check stagger coordinates differ
      await firstTile.focus();
      await page.keyboard.press("Enter");
      await page.waitForTimeout(150);
      assert.equal(await page.locator("footer .clip").count(), 2, "Should have 2 clips");
      const xy2 = await readXY();
      assert.ok(
        xy1.x !== xy2.x || xy1.y !== xy2.y,
        `Second inserted item should be staggered (${JSON.stringify(xy1)} vs ${JSON.stringify(xy2)})`,
      );

      // Personal SVG upload & delete button
      const svgPayload =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="10" y="10" width="80" height="80" fill="none" stroke="#111" stroke-width="4"/></svg>';
      const libFile = page.locator('aside.left label.file input[type="file"][accept=".svg"]').first();
      await libFile.setInputFiles({
        name: "custom-box.svg",
        mimeType: "image/svg+xml",
        buffer: Buffer.from(svgPayload),
      });
      const personalTile = page.locator("aside.left .tile:has(button.delMine)").first();
      await personalTile.waitFor({ timeout: 5000 });
      await personalTile.hover();
      const delMine = personalTile.locator('button.delMine[title="Remove imported artwork"]');
      await delMine.waitFor({ state: "visible", timeout: 5000 });
      await delMine.click();
      await page.waitForTimeout(100);
      assert.equal(
        await page.locator('aside.left button.delMine[title="Remove imported artwork"]').count(),
        0,
        "Personal SVG should be deleted",
      );
      console.log("  ✓ Journey 2: Library Enter insert, stagger, Personal SVG delete");
    }

    // -----------------------------------------------------------------------
    // Journey 3: Marquee box-select, Group, Copy/Paste, Nudge, Undo/Redo, Coalescing
    // -----------------------------------------------------------------------
    {
      // Drag marquee across the whole center of the board to catch both staggered items
      const boardBox = await page.locator(".board").boundingBox();
      assert.ok(boardBox && boardBox.width > 100, "Board should be visible");
      await page.mouse.move(boardBox.x + 20, boardBox.y + 20);
      await page.mouse.down();
      await page.mouse.move(boardBox.x + boardBox.width - 20, boardBox.y + boardBox.height - 20, {
        steps: 8,
      });
      await page.mouse.up();
      await page.waitForSelector(".multiNotice");
      assert.ok(
        (await page.locator(".multiNotice").textContent()).includes("2 selected"),
        "Marquee drag should select 2 items",
      );

      // Verify srOnly live region announced selection
      const announceMarquee = await page
        .locator('.srOnly[role="status"][aria-live="polite"]')
        .textContent();
      assert.ok(
        /Selected 2 items/i.test(announceMarquee || ""),
        "Live region should announce selection, got: " + announceMarquee,
      );

      // Group, Copy, Paste -> 4 clips
      await page.keyboard.press("Control+g");
      await page.waitForTimeout(100);
      await page.keyboard.press("Control+c");
      await page.waitForTimeout(100);
      await page.keyboard.press("Control+v");
      await page.waitForTimeout(250);
      assert.equal(
        await page.locator("footer .clip").count(),
        4,
        "Ctrl+C / Ctrl+V on 2 grouped items should produce 4 clips",
      );

      // Nudge with ArrowRight and Shift+ArrowDown
      const beforeNudge = await readXY();
      await page.keyboard.press("ArrowRight");
      await page.waitForTimeout(80);
      await page.keyboard.press("Shift+ArrowDown");
      await page.waitForTimeout(80);
      const afterNudge = await readXY();
      assert.ok(
        afterNudge.x > beforeNudge.x && afterNudge.y > beforeNudge.y,
        `Arrow nudge should move X/Y (${JSON.stringify(beforeNudge)} -> ${JSON.stringify(afterNudge)})`,
      );

      // Undo / Redo check
      await page.keyboard.press("Control+z");
      await page.waitForTimeout(100);
      const afterUndo = await readXY();
      assert.equal(afterUndo.x, beforeNudge.x, "Undo should revert nudge X");
      assert.equal(afterUndo.y, beforeNudge.y, "Undo should revert nudge Y");
      await page.keyboard.press("Control+Shift+z");
      await page.waitForTimeout(100);
      const afterRedo = await readXY();
      assert.equal(afterRedo.x, afterNudge.x, "Redo should restore nudge X");

      // Typing coalescing on a new Text item
      await page.locator('button[title*="Text"]').first().click();
      await page.waitForTimeout(150);
      const textArea = page.locator("aside.right textarea").first();
      await textArea.waitFor({ timeout: 5000 });
      const origText = await textArea.inputValue();
      await textArea.click();
      await page.keyboard.press("End");
      await page.keyboard.type(" 1234567890abcdefghij", { delay: 5 });
      await page.waitForTimeout(100);
      assert.ok(
        (await textArea.inputValue()).endsWith("1234567890abcdefghij"),
        "Typed 20 chars should appear in textarea",
      );
      await textArea.blur();
      await page.keyboard.press("Control+z");
      await page.waitForTimeout(100);
      assert.equal(
        await textArea.inputValue(),
        origText,
        "Single Ctrl+Z should revert entire coalesced typing burst",
      );
      console.log("  ✓ Journey 3: Marquee, group, clipboard, nudge, undo/redo, typing coalescing");
    }

    // -----------------------------------------------------------------------
    // Journey 4: Inline text edit, empty clear preserves text + toast, Space guard
    // -----------------------------------------------------------------------
    {
      // Ensure canvas shows the text item centered in view
      await page.locator('button[title="Fit board"]').click();
      await page.waitForTimeout(100);
      // Select last clip (the text item we just created)
      await page.locator("footer .clip").last().click();
      await page.waitForTimeout(100);
      const textArea = page.locator("aside.right textarea").first();
      await page.locator(".board").dblclick();
      await page.waitForSelector(".inlineType", { timeout: 5000 });
      await page.locator(".inlineType").fill("Hello InkTrail");
      await page.locator(".inlineType").press("Enter");
      await page.waitForTimeout(100);
      assert.equal(await textArea.inputValue(), "Hello InkTrail", "Inline edit should update text");

      // Double click again and clear to whitespace -> toast alert, preserves text
      await page.locator(".board").dblclick();
      await page.waitForSelector(".inlineType");
      await page.locator(".inlineType").fill("   ");
      await page.locator(".inlineType").press("Enter");
      await page.waitForSelector('.toast[role="alert"]', { timeout: 5000 });
      assert.equal(
        await textArea.inputValue(),
        "Hello InkTrail",
        "Clearing inline text must preserve previous non-empty text",
      );

      // Space on a focused toolbar button activates it without toggling playback
      const gridBtn = page.locator('button[title="Snap to 40 unit grid"]');
      await gridBtn.focus();
      const wasActive = await gridBtn.getAttribute("aria-pressed");
      await page.keyboard.press("Space");
      await page.waitForTimeout(100);
      const nowActive = await gridBtn.getAttribute("aria-pressed");
      assert.notEqual(nowActive, wasActive, "Space on focused button should toggle button");
      assert.equal(
        await page.locator('button[title="Pause"]').count(),
        0,
        "Space on focused button must NOT start board playback",
      );
      console.log("  ✓ Journey 4: Inline text edit, empty-text toast guard, Space guard");
    }

    // -----------------------------------------------------------------------
    // Journey 5: Timeline trim, +Track, accessible file input, audio WAV drag
    // -----------------------------------------------------------------------
    {
      const clip = page.locator("footer .clip").first();
      await clip.click();
      await page.waitForTimeout(100);
      const getDrawDuration = async () =>
        page.evaluate(() => {
          const labels = [...document.querySelectorAll("aside.right label")];
          const lbl = labels.find((l) => /Draw \(s\)|Duration/i.test(l.textContent));
          return lbl?.querySelector("input") ? Number(lbl.querySelector("input").value) : NaN;
        });
      const durBefore = await getDrawDuration();
      const grip = clip.locator(".trimGrip");
      const gripBox = await grip.boundingBox();
      assert.ok(gripBox, ".trimGrip should be visible on clip");
      await page.mouse.move(gripBox.x + gripBox.width / 2, gripBox.y + gripBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(gripBox.x + gripBox.width / 2 + 60, gripBox.y + gripBox.height / 2, {
        steps: 5,
      });
      await page.mouse.up();
      await page.waitForTimeout(100);
      const durAfter = await getDrawDuration();
      assert.ok(
        Number.isFinite(durAfter) && durAfter > durBefore,
        `Dragging .trimGrip right should increase duration (${durBefore} -> ${durAfter})`,
      );

      // Move cursor to non-zero time and click + Track
      const scrub = page.locator('footer .tracks input[type="range"]').first();
      await scrub.fill("2");
      await scrub.dispatchEvent("input");
      await page.waitForTimeout(100);
      const clipCountBeforeTrack = await page.locator("footer .clip").count();
      await page.locator('button[title="Move selected clip to a new track"]').click();
      await page.waitForTimeout(150);
      assert.ok(
        (await page.locator("footer .clip").count()) >= clipCountBeforeTrack,
        "+ Track should preserve existing clips cleanly",
      );

      // Switch to Audio panel and assert .file input is focusable (not display: none)
      await page.locator('nav button[title="Audio"]').click();
      const audioFileInput = page.locator('aside.left label.file input[type="file"][accept*="audio"]').first();
      await audioFileInput.waitFor({ timeout: 5000 });
      const displayVal = await audioFileInput.evaluate((el) => getComputedStyle(el).display);
      assert.notEqual(displayVal, "none", ".file input must not be display: none");

      // Upload a 1s silent PCM WAV and verify .wave renders + drag increases Start (s)
      await audioFileInput.setInputFiles({
        name: "silent.wav",
        mimeType: "audio/wav",
        buffer: makeSilentWav(1, 8000),
      });
      const wave = page.locator("footer .wave").first();
      await wave.waitFor({ timeout: 5000 });
      await wave.click();
      await page.waitForTimeout(120);
      const readAudioStart = async () =>
        page.evaluate(() => {
          const labels = [...document.querySelectorAll("aside.left label")];
          const lbl = labels.find((l) => l.textContent.trim().startsWith("Start (s)"));
          return lbl?.querySelector("input") ? Number(lbl.querySelector("input").value) : 0;
        });
      const startBefore = await readAudioStart();
      const waveBox = await wave.boundingBox();
      assert.ok(waveBox, ".wave should have bounding box");
      await page.mouse.move(waveBox.x + Math.min(20, waveBox.width / 2), waveBox.y + waveBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(
        waveBox.x + Math.min(20, waveBox.width / 2) + 80,
        waveBox.y + waveBox.height / 2,
        { steps: 5 },
      );
      await page.mouse.up();
      await page.waitForTimeout(150);
      const startAfter = await readAudioStart();
      assert.ok(
        startAfter > startBefore,
        `Dragging .wave right should increase Start (s) (${startBefore} -> ${startAfter})`,
      );
      console.log("  ✓ Journey 5: Timeline trim, +Track, accessible file input, audio WAV drag");
    }

    // -----------------------------------------------------------------------
    // Journey 6: Export Selected clips guard, About dialog, Ctrl+K Desk, NaN guard
    // -----------------------------------------------------------------------
    {
      // Clear selection via clicking empty space on board corner (small click)
      const boardBox = await page.locator(".board").boundingBox();
      await page.mouse.click(boardBox.x + 8, boardBox.y + 8);
      await page.waitForTimeout(80);

      await page.getByRole("button", { name: "Export" }).click();
      await page.waitForSelector('.dialog[role="dialog"][aria-modal="true"]');
      const rangeSelect = page.locator('.dialog label:has-text("Range") select');
      await rangeSelect.selectOption("Selected clips");
      await page.waitForTimeout(100);
      const dialogText = await page.locator(".dialog").textContent();
      assert.ok(
        dialogText.includes("Select at least one clip"),
        "Export modal should warn when Selected clips has no selection",
      );
      assert.equal(
        await page.locator(".dialog button.primary").first().isDisabled(),
        true,
        "Render button should be disabled when Selected clips has no selection",
      );
      await page.keyboard.press("Escape");
      await page.waitForTimeout(100);
      assert.equal(await page.locator(".dialog").count(), 0, "Escape closes Export modal");

      // About modal
      await page.locator('button[title="About InkTrail and updates"]').click();
      await page.waitForSelector('.dialog.about[role="dialog"][aria-modal="true"]');
      await page.keyboard.press("Escape");
      await page.waitForTimeout(100);
      assert.equal(await page.locator(".dialog.about").count(), 0, "Escape closes About modal");

      // Command palette -> Production desk
      await page.keyboard.press("Control+k");
      const paletteInput = page.locator('.room input[placeholder="Search commands and help"]');
      await paletteInput.waitFor({ timeout: 5000 });
      await paletteInput.fill("Desk");
      await paletteInput.press("Enter");
      const deskRegion = page.locator('[role="region"][aria-label="Production desk"]');
      await deskRegion.waitFor({ timeout: 5000 });

      // Select a clip and clear Motion cycles -> must NOT produce NaN
      await page.locator("footer .clip").first().click();
      await page.waitForTimeout(100);
      const cyclesInput = page.locator('label:has-text("Motion cycles") input').first();
      if ((await cyclesInput.count()) > 0) {
        await cyclesInput.fill("");
        await page.waitForTimeout(80);
        const val = await cyclesInput.inputValue();
        assert.notEqual(val, "NaN", "Clearing Motion cycles must never produce NaN");
        assert.ok(Number.isFinite(Number(val)), "Motion cycles should remain numeric");
      }
      // Close Production desk
      await page.keyboard.press("Escape");
      console.log("  ✓ Journey 6: Export guard, About modal, Ctrl+K Desk, Motion cycles NaN guard");
    }

    // -----------------------------------------------------------------------
    // Journey 7: Live computed WCAG >= 4.5:1 contrast in Daylight & High contrast
    // -----------------------------------------------------------------------
    {
      // Ensure .lesson and .toast are visible while testing contrast
      if ((await page.locator(".lesson").count()) === 0) {
        await page.locator('button[title="Project home"]').click();
        await page.waitForSelector('.hub[role="dialog"]');
        await page.getByRole("button", { name: "Guided tutorial" }).click();
        await page.waitForSelector(".lesson");
      }
      // Trigger toast (empty inline text) via Export check? Even simpler: dispatch inktrail-notice
      await page.evaluate(() => {
        window.dispatchEvent(
          new CustomEvent("inktrail-notice", { detail: "Contrast check notice" }),
        );
      });
      await page.waitForSelector('.toast[role="alert"]');

      const checkContrast = async (theme) => {
        await page.locator('button[title="Workspace and handbook"]').click();
        await page.waitForSelector('.room, section[aria-label*="Workspace" i], .dialog');
        const themeSel = page.locator('label:has-text("Theme") select').first();
        await themeSel.selectOption(theme);
        // Close ControlRoom
        await page.keyboard.press("Escape");
        await page.waitForTimeout(120);
        if ((await page.locator('label:has-text("Theme") select').count()) > 0) {
          await page.getByRole("button", { name: "Close" }).first().click().catch(() => {});
          await page.waitForTimeout(100);
        }

        const results = await page.evaluate(() => {
          const parseRgba = (s) => {
            const m = s.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
            if (!m) return null;
            return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
          };
          const blend = (fg, bg) => {
            const a = fg[3] + bg[3] * (1 - fg[3]);
            if (a === 0) return [255, 255, 255, 1];
            return [
              (fg[0] * fg[3] + bg[0] * bg[3] * (1 - fg[3])) / a,
              (fg[1] * fg[3] + bg[1] * bg[3] * (1 - fg[3])) / a,
              (fg[2] * fg[3] + bg[2] * bg[3] * (1 - fg[3])) / a,
              a,
            ];
          };
          const effectiveBg = (el) => {
            const layers = [];
            let cur = el;
            while (cur && cur.nodeType === 1) {
              const c = parseRgba(getComputedStyle(cur).backgroundColor);
              if (c && c[3] > 0) layers.push(c);
              cur = cur.parentElement;
            }
            let bg = [255, 255, 255, 1];
            for (let i = layers.length - 1; i >= 0; i--) bg = blend(layers[i], bg);
            return bg;
          };
          const lum = (rgb) => {
            const [r, g, b] = rgb.slice(0, 3).map((v) => {
              const c = v / 255;
              return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
            });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const ratio = (c1, c2) => {
            const l1 = lum(c1);
            const l2 = lum(c2);
            return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          };

          const checks = [];
          const inspect = (label, el) => {
            if (!el) return;
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) return;
            const fg = parseRgba(getComputedStyle(el).color);
            const bg = effectiveBg(el);
            if (!fg) return;
            checks.push({
              label,
              ratio: Number(ratio(blend(fg, bg), bg).toFixed(2)),
              fg: getComputedStyle(el).color,
              bg: `rgb(${Math.round(bg[0])},${Math.round(bg[1])},${Math.round(bg[2])})`,
            });
          };

          inspect(".lesson", document.querySelector(".lesson span") || document.querySelector(".lesson"));
          inspect(".toast", document.querySelector(".toast span") || document.querySelector(".toast"));
          for (const btn of document.querySelectorAll("button.primary, button.active")) {
            inspect("btn:" + btn.textContent.trim().slice(0, 20), btn);
            for (const sub of btn.querySelectorAll("small, span")) {
              if (sub.textContent.trim()) {
                inspect("btn-sub:" + sub.textContent.trim().slice(0, 20), sub);
              }
            }
          }
          return checks;
        });

        assert.ok(results.length >= 3, `Expected contrast checks for ${theme}`);
        const failures = results.filter((r) => r.ratio < 4.5);
        assert.equal(
          failures.length,
          0,
          `WCAG < 4.5:1 failures in ${theme}: ` + JSON.stringify(failures),
        );
      };

      await checkContrast("Daylight");
      await checkContrast("High contrast");
      console.log("  ✓ Journey 7: Computed WCAG >= 4.5:1 contrast in Daylight & High contrast");
    }

    // -----------------------------------------------------------------------
    // Journey 8: Panel ergonomics (Audio, Cast, Studio)
    // -----------------------------------------------------------------------
    {
      // Audio
      await page.locator('nav button[title="Audio"]').click();
      await page.waitForSelector('aside.left button:has-text("Record narration")');
      const audioOrder = await page.evaluate(() => {
        const btn = [...document.querySelectorAll("aside.left button")].find((b) =>
          b.textContent.includes("Record narration"),
        );
        const det = [...(btn?.closest(".scroll")?.querySelectorAll("details") || [])].find((d) =>
          d.textContent.includes("Recording & mix settings"),
        );
        const cb = [...document.querySelectorAll("aside.left label")].find((l) =>
          l.textContent.includes("Play board while recording"),
        );
        return {
          aboveDetails:
            !!btn &&
            !!det &&
            Boolean(btn.compareDocumentPosition(det) & Node.DOCUMENT_POSITION_FOLLOWING),
          hasSyncCheckbox: !!cb,
        };
      });
      assert.equal(audioOrder.aboveDetails, true, "Record narration must appear above <details>");
      assert.equal(audioOrder.hasSyncCheckbox, true, "Play board while recording checkbox must exist");

      // Cast: Eyewear has no empty "" option; Story cast hides procedural controls
      await page.locator('nav button[title="Cast"]').click();
      await page.waitForSelector('aside.left select[aria-label="Story cast character"]');
      const eyewearEmpty = await page.evaluate(() => {
        const lbl = [...document.querySelectorAll("aside.left label")].find((l) =>
          l.textContent.trim().startsWith("Eyewear"),
        );
        const opts = [...(lbl?.querySelectorAll("option") || [])];
        return opts.some((o) => o.value === "");
      });
      assert.equal(eyewearEmpty, false, "Eyewear select must have no empty value option");

      // Studio: Follow script with timed camera disabled when items exist
      await page.locator('nav button[title="Studio"]').click();
      await page.locator('aside.left summary:has-text("Script to storyboard")').click();
      await page.waitForSelector('aside.left label:has-text("Follow script with timed camera")');
      const followDisabled = await page
        .locator('aside.left label:has-text("Follow script with timed camera") input')
        .isDisabled();
      assert.equal(
        followDisabled,
        true,
        "Follow script with timed camera should be disabled when canvas items exist",
      );
      console.log("  ✓ Journey 8: Audio, Cast, and Studio panel ergonomics");
    }

    // -----------------------------------------------------------------------
    // Journey 9: ControlRoom Keyboard shortcuts & srOnly live region
    // -----------------------------------------------------------------------
    {
      await page.locator('button[title="Workspace and handbook"]').click();
      await page.waitForSelector('summary:has-text("Keyboard shortcuts")');
      const liveText = await page
        .locator('.srOnly[role="status"][aria-live="polite"]')
        .textContent();
      assert.ok(
        liveText !== null && liveText.trim().length > 0,
        "srOnly aria-live region should hold latest announcement",
      );
      console.log("  ✓ Journey 9: ControlRoom shortcuts & aria-live polite announcements");
    }

    assert.equal(
      errors.length,
      0,
      "Unexpected browser errors encountered:\n" + errors.join("\n"),
    );
    console.log("UI E2E suite passed (all 9 Chromium journeys, 0 pageerror/dialog/console.error)");
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
