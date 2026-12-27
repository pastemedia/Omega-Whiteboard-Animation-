const { candidate, updater } = require("./updates.cjs");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const home = fs.mkdtempSync(path.join(os.tmpdir(), "ink-update-test-"));
const next =
  Number(require("./package.json").version.split(".")[0]) + 1 + ".0.0";
const name = "InkTrail-" + next + "-Setup-x64.exe";
const asset = {
  name,
  size: 3,
  digest:
    "sha256:" +
    require("node:crypto").createHash("sha256").update("abc").digest("hex"),
  browser_download_url:
    "https://github.com/pastemedia/Omega-Whiteboard-Animation-/releases/download/v" +
    next +
    "/" +
    name,
};
const release = { tag_name: "v" + next, assets: [asset] };
assert.equal(candidate(release, next), undefined);
assert.equal(candidate(release, next.replace(/0$/, "1")), undefined);
assert.equal(candidate({ ...release, prerelease: true }), undefined);
assert.throws(() =>
  candidate({
    ...release,
    assets: [{ ...asset, browser_download_url: "https://example.com/" }],
  }),
);
async function test() {
  let data = "bad";
  const u = updater(home, async (url) =>
    url === asset.browser_download_url
      ? new Response(data)
      : Response.json(release),
  );
  assert.equal(u.state.automatic, false);
  await u.check();
  assert.equal(u.state.ready, false);
  data = "abc";
  await u.check();
  assert.equal(u.state.ready, true);
  let launches = 0;
  await u.install(() => launches++);
  fs.writeFileSync(path.join(home, "updates", name), "xyz");
  await u.install(() => launches++);
  assert.equal(launches, 1);
  assert.equal(u.state.ready, false);
  const offline = updater(home, async () => {
    throw Error();
  });
  await offline.check();
  assert.match(offline.state.message, /connection/);
  console.log("Update checks passed");
}
test().finally(() => fs.rmSync(home, { recursive: true }));
