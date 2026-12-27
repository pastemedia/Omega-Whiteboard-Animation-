import React, { useState, useEffect, useRef } from "react";
import { Stage, home } from "./engine";
import { directorCamera } from "./motion";

export function samePage(a, b) {
  let changed = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (
      Math.max(
        Math.abs(a[i] - b[i]),
        Math.abs(a[i + 1] - b[i + 1]),
        Math.abs(a[i + 2] - b[i + 2]),
        Math.abs(a[i + 3] - b[i + 3]),
      ) > 32 &&
      ++changed > Math.max(2, Math.floor(a.length / 12000))
    )
      return false;
  }
  return true;
}
export function cutIndex(p, plan, range) {
  if (p.independentCamera || p.items.some((o) => o.at != null || o.lane))
    return -1;
  return plan.findIndex(
    (s, i) =>
      i > 0 &&
      s.start <= range.start + 1e-6 &&
      s.draw >= range.end - 1e-6 &&
      s.draw > s.start &&
      !p.items[i].locked &&
      !p.items[i - 1].locked,
  );
}
export function holdThenCut(items, index) {
  const delay = items[index].transition;
  return items.map((o, i) =>
    i === index - 1
      ? { ...o, pause: (o.pause || 0) + delay }
      : i === index
        ? { ...o, transition: 0 }
        : o,
  );
}
export async function scanBoard(p, total, rate, signal, tick) {
  const longest = Math.max(p.width, p.height);
  const w = Math.max(1, Math.round((256 * p.width) / longest)),
    h = Math.max(1, Math.round((256 * p.height) / longest));
  const stage = new Stage(),
    board = { ...p, hand: "Hidden", captions: [] };
  const read = (canvas) =>
    canvas.getContext("2d").getImageData(0, 0, w, h).data;
  const n = Math.ceil(total * rate),
    ranges = [];
  try {
    const blank = read(stage.render({ ...board, items: [] }, home, 0, w, h));
    let next = performance.now() + 35;
    for (let i = 0; i < n; i++) {
      if (signal.aborted) return null;
      const t = i / rate;
      const frame = stage.render(board, directorCamera(board, t), t, w, h);
      if (samePage(read(frame), blank)) {
        if (ranges.at(-1)?.last === i - 1) {
          ranges.at(-1).last = i;
          ranges.at(-1).end = Math.min(total, (i + 1) / rate);
        } else
          ranges.push({
            start: t,
            end: Math.min(total, (i + 1) / rate),
            last: i,
          });
      }
      if (performance.now() > next) {
        tick((i + 1) / n);
        await new Promise((resolve) => setTimeout(resolve, 8));
        next = performance.now() + 35;
      }
    }
    return ranges;
  } finally {
    stage.dispose();
  }
}
export function GapReview({ p, total, plan, change, jump }) {
  const current = useRef(null),
    skipClearRef = useRef(false);
  const [progress, setProgress] = useState(null),
    [ranges, setRanges] = useState(null),
    [quick, setQuick] = useState(total > 60),
    [message, setMessage] = useState("");
  const cancel = () => {
    current.current?.abort();
    current.current = null;
    setProgress(null);
  };
  useEffect(() => {
    if (skipClearRef.current) {
      skipClearRef.current = false;
      return;
    }
    cancel();
    setRanges(null);
    setMessage("");
    return () => {
      current.current?.abort();
      current.current = null;
    };
  }, [p, total]);
  const run = async () => {
    const job = (current.current = new AbortController());
    setProgress(0);
    setMessage("");
    setRanges(null);
    try {
      const result = await scanBoard(
        p,
        total,
        quick ? 4 : p.fps,
        job.signal,
        setProgress,
      );
      if (!job.signal.aborted) setRanges(result);
    } catch (err) {
      if (!job.signal.aborted) setMessage("Scan stopped. " + err.message);
    } finally {
      if (current.current === job) cancel();
    }
  };
  return (
    <details className="gapReview">
      <summary>Check for blank frames</summary>
      <p>
        Compare the artwork to the empty board at preview size. Hands and
        captions are ignored. Faint strokes, fades and deliberate holds can
        trigger warnings.
      </p>
      {p.items.some((o) => o.video) ? (
        <p>Video layers require manual playback review.</p>
      ) : (
        <>
          <label>
            <input
              type="checkbox"
              checked={quick}
              disabled={progress != null}
              onChange={(e) => {
                setQuick(e.target.checked);
                setRanges(null);
              }}
            />{" "}
            Quick scan · 4 samples per second
          </label>
          {quick && (
            <small>
              Quick scan previews 4 fps. Uncheck for frame-accurate ‘Hold then
              cut’ fixes.
            </small>
          )}
          {progress == null ? (
            <button onClick={run}>
              Scan {quick ? "preview" : "every frame"}
            </button>
          ) : (
            <>
              <progress value={progress} max="1" />
              <button onClick={cancel}>Stop scan</button>
            </>
          )}
          {message && <p role="alert">{message}</p>}
          {ranges && (
            <div>
              <p role="status">
                {ranges.length
                  ? ranges.length + " possible blank intervals"
                  : "No blank frames detected in this scan."}
              </p>
              {ranges.slice(0, 50).map((r) => {
                const index = quick ? -1 : cutIndex(p, plan, r);
                return (
                  <div className="row" key={r.start}>
                    <button onClick={() => jump(r.start)}>
                      Inspect {r.start.toFixed(3)} – {r.end.toFixed(3)} s
                    </button>
                    {index > 0 && (
                      <button
                        onClick={() => {
                          skipClearRef.current = true;
                          setRanges((prev) =>
                            prev ? prev.filter((item) => item !== r) : prev,
                          );
                          change({ items: holdThenCut(p.items, index) });
                        }}
                      >
                        Hold then cut
                      </button>
                    )}
                  </div>
                );
              })}
              {ranges.length > 50 && (
                <small>Showing the first 50 intervals.</small>
              )}
              {ranges.some((r) => !quick && cutIndex(p, plan, r) > 0) && (
                <small>
                  Hold then cut moves the camera travel time into the preceding
                  pause. Drawing start times stay fixed. Close Export to undo.
                </small>
              )}
            </div>
          )}
        </>
      )}
    </details>
  );
}
