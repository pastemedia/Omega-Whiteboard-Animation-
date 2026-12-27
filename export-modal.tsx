import React from "react";
import { Download, X } from "lucide-react";
import { GapReview } from "./gap-review";
import { Queue } from "./professional";
import { vectors } from "./delivery";
import { channels, wav } from "./audio";
import { B, N, Select, timecode, pack, describe } from "./studio-ui";

const api = window.ink;

export function Review({ p, total, plan, fonts }) {
  const issues = [];
  const ids = new Set(p.items.map((o) => o.id));
  p.items.forEach((o, i) => {
    const label = i + 1 + " · " + o.name;
    if (o.text && !o.svg && fonts.length && !fonts.includes(o.font))
      issues.push(label + " may use a fallback font.");
    if (o.actor?.target && !ids.has(o.actor.target))
      issues.push(label + " has a missing gaze target.");
    if (o.parent && !ids.has(o.parent))
      issues.push(label + " has a missing parent.");
    if (plan[i].end - plan[i].start < 1 / p.fps)
      issues.push(label + " is shorter than one frame.");
  });
  let end = 0;
  for (const c of [...(p.captions || [])].sort((a, b) => a.start - b.start)) {
    const prefix = timecode(c.start) + " · ";
    if (c.start < end) issues.push(prefix + "Caption overlap.");
    if (c.end <= c.start || c.end > total)
      issues.push(prefix + "Check caption boundaries.");
    else if ([...String(c.text || "")].length / (c.end - c.start) > 20)
      issues.push(prefix + "Fast caption. Allow more reading time.");
    end = Math.max(end, c.end);
  }
  if (p.independentCamera && p.cameraCues?.some((c) => c.time > total))
    issues.push("Camera keys extend past the board.");
  return (
    <details>
      <summary>Board checks · {issues.length} notes</summary>
      <p>
        Entire board · {Math.ceil(total * p.fps).toLocaleString()} frames at{" "}
        {p.fps} fps
      </p>
      {issues.length ? (
        issues.slice(0, 50).map((s, i) => <p key={i}>{s}</p>)
      ) : (
        <p>No timing, link or font warnings detected.</p>
      )}
      {issues.length > 50 && <p>Showing first 50 notes.</p>}
    </details>
  );
}

export const ExportModal = React.memo(function ExportModal({
  p,
  total,
  plan,
  fonts,
  items,
  selected,
  change,
  prefs,
  savePrefs,
  progress,
  batchLabel,
  eta,
  finishing,
  paused,
  background,
  recording,
  format,
  Format,
  range,
  Range,
  alpha,
  Alpha,
  probe,
  Probe,
  interval,
  render,
  printShots,
  batch,
  hold,
  cancelExport,
  seek,
  Saved,
  close,
}) {
  const missingSelection = range === "Selected clips" && !selected.length;
  return (
    <div className="modal">
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Export video"
      >
        <h2>
          Export video{" "}
          {progress === null && <B icon={X} title="Close" onClick={close} />}
        </h2>
        {progress === null ? (
          <>
            <GapReview
              {...{ p, total, plan, change }}
              jump={(t) => {
                close();
                seek(t);
              }}
            />
            <Review {...{ p, total, plan, fonts }} />
            <Select
              label="Preset"
              list={[
                "Custom",
                "1280 × 720",
                "1920 × 1080",
                "3840 × 2160",
                "1080 × 1920",
                "1080 × 1080",
              ]}
              value={
                [
                  "1280 × 720",
                  "1920 × 1080",
                  "3840 × 2160",
                  "1080 × 1920",
                  "1080 × 1080",
                ].includes(p.width + " × " + p.height)
                  ? p.width + " × " + p.height
                  : "Custom"
              }
              set={(s) => {
                if (s !== "Custom") {
                  let [width, height] = s.split(" × ").map(Number);
                  change({ width, height });
                }
              }}
            />
            <div className="row">
              {["width", "height"].map((k) => (
                <N
                  key={k}
                  label={k}
                  value={p[k]}
                  min={64}
                  max={4096}
                  step={2}
                  set={(v) => change({ [k]: Math.round(v / 2) * 2 })}
                />
              ))}
              <Select
                value={p.fps}
                label="FPS"
                list={[24, 30, 60]}
                set={(fps) => change({ fps: +fps })}
              />
            </div>
            <label>
              <input
                type="checkbox"
                checked={!!p.gpu}
                onChange={(e) => change({ gpu: e.target.checked })}
              />{" "}
              Try GPU encoding · CPU fallback
            </label>
            <div className="row">
              <Select
                label="Format"
                list={["MP4", "WebM", "GIF", "PNG", "HEVC", "AV1", "ProRes"]}
                value={format}
                set={Format}
              />
              <Select
                label="Range"
                list={["Entire board", "Current scene", "Selected clips"]}
                value={range}
                set={Range}
              />
            </div>
            {["AV1", "HEVC"].includes(format) && (
              <label>
                <input
                  type="checkbox"
                  checked={!!p.modernGpu}
                  onChange={(e) => change({ modernGpu: e.target.checked })}
                />{" "}
                Probe hardware encoder first · CPU fallback
              </label>
            )}
            {format === "MP4" && p.gpu && (
              <>
                <Select
                  label="Preferred encoder"
                  list={["Auto", "h264_nvenc", "h264_qsv", "h264_amf"]}
                  value={p.encoder || "Auto"}
                  set={(encoder) => change({ encoder })}
                />
                <button
                  onClick={async () => {
                    Probe("Testing…");
                    Probe(
                      (await api.diagnose(p.width, p.height)).join(", ") ||
                        "CPU only",
                    );
                  }}
                >
                  Check GPU support
                </button>
                <small>{probe}</small>
              </>
            )}
            {["PNG", "WebM", "ProRes"].includes(format) && (
              <label>
                <input
                  type="checkbox"
                  checked={alpha}
                  onChange={(e) => Alpha(e.target.checked)}
                />{" "}
                Transparent background
              </label>
            )}
            <p>
              {timecode(interval()[1] - interval()[0])} ·{" "}
              {format === "PNG"
                ? "New folder of silent frames"
                : format === "GIF"
                  ? "Silent loop · 15 fps"
                  : format === "WebM"
                    ? "VP9 / Opus"
                    : format === "ProRes"
                      ? "MOV • ProRes 4444 / AAC"
                      : format === "MP4"
                        ? "H.264 / AAC"
                        : "MP4 • " +
                          format +
                          (p.modernGpu
                            ? " / AAC • Auto"
                            : " / AAC • CPU")}{" "}
              · Range includes all visible layers between endpoints.
            </p>
            {channels(p).length > 0 && (
              <button
                onClick={async () => {
                  const bytes = await wav(p, total);
                  if (bytes) await api.writeAsset(p.name, "wav", bytes);
                }}
              >
                Export full audio mix
              </button>
            )}

            {missingSelection && (
              <p role="alert">
                Select at least one clip before exporting Selected clips.
              </p>
            )}

            <B
              cls="primary"
              icon={Download}
              disabled={!total || recording || missingSelection}
              onClick={() => render()}
            >
              Save {format}
            </B>
            <button
              disabled={!total || recording || missingSelection}
              onClick={() => render(false, p, false, null, true)}
            >
              Render {format} in background
            </button>
            <small>
              Exports a snapshot while you edit. Keep this board open. Click the
              percentage to pause or cancel. Background export uses additional
              memory.
            </small>
            <button
              disabled={!items.length || recording}
              onClick={() => printShots()}
            >
              Save storyboard PDF
            </button>
            <details>
              <summary>Slides and editable artwork</summary>
              <p>
                PowerPoint uses shot images, editable captions and narration
                notes. SVGs are original source drawings with a JSON timeline.
                Open external SVGs only from trusted projects.
              </p>
              <button
                disabled={!items.length || recording}
                onClick={() => printShots(true)}
              >
                Save PowerPoint
              </button>
              <button
                disabled={!items.length || recording}
                onClick={() => printShots("html")}
              >
                Save offline HTML storyboard
              </button>
              <button
                disabled={!items.length || recording}
                onClick={() => printShots("otio")}
              >
                Save OTIO storyboard
              </button>
              <small>
                Extract the ZIP before opening story.otio. It includes timed
                scene stills and a stereo WAV mix when audio is present.
              </small>
              <button
                disabled={!items.length || recording}
                onClick={async () => {
                  try {
                    if (
                      await api.writeAsset(
                        p.name + " drawings",
                        "zip",
                        vectors(p),
                      )
                    )
                      Saved("Vector sources saved");
                  } catch (e) {
                    describe(e);
                  }
                }}
              >
                Save SVG sources
              </button>
            </details>
            <label>
              New queue cache per job
              <select
                value={prefs.cacheMB ?? 1024}
                onChange={(e) => savePrefs({ cacheMB: +e.target.value })}
              >
                {[0, 256, 1024, 4096, 16384].map((v) => (
                  <option key={v} value={v}>
                    {v ? v + " MB" : "Off"}
                  </option>
                ))}
              </select>
            </label>
            <Queue {...{ p, pack, batch }} disabled={!total || recording} />
            <label className="file">
              Batch render projects
              <input
                type="file"
                disabled={recording}
                accept=".inktrail"
                multiple
                onChange={(e) => {
                  const files = [...e.target.files];
                  e.target.value = "";
                  batch(files);
                }}
              />
            </label>
            <B
              cls="wide active"
              disabled={!total || recording}
              onClick={() => render(true)}
            >
              Export Omega Motion (.omotion)
            </B>
            <small>
              Includes rendered video, separate WAV tracks and editable InkTrail
              source.
            </small>
          </>
        ) : (
          <>
            <progress max={1} value={progress} />
            <p>
              {batchLabel} Rendering {Math.round(progress * 100)}%
            </p>
            <small>{eta}</small>
            <button disabled={finishing} onClick={() => hold(!paused)}>
              {paused ? "Resume" : "Pause"}
            </button>
            {background && <button onClick={close}>Keep editing</button>}
            <B disabled={finishing} onClick={cancelExport}>
              Cancel
            </B>
          </>
        )}
      </div>
    </div>
  );
});
