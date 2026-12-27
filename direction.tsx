import React, { useState } from "react";
import { shotPreset, moves } from "./pace";
import { directorCamera } from "./motion";

export function Directions({ p, change, o, patch, cam, recall }) {
  const [name, Name] = useState("");
  const marks = p.views || [];
  return (
    <details className="direction">
      <summary>Saved views and shot presets</summary>
      <div className="row">
        <input
          value={name}
          maxLength={36}
          placeholder="View name"
          aria-label="View name"
          onChange={(e) => Name(e.target.value)}
        />
        <button
          onClick={() => {
            change({
              views: [
                ...marks,
                {
                  name: name.trim() || "View " + (marks.length + 1),
                  cam: { ...cam },
                },
              ],
            });
            Name("");
          }}
        >
          Bookmark
        </button>
      </div>
      {marks.map((m, i) => (
        <div key={i} className="row">
          <button onClick={() => recall(m.cam)}>{m.name}</button>
          <button
            title="Delete bookmark"
            onClick={() => change({ views: marks.filter((_, n) => n !== i) })}
          >
            ×
          </button>
        </div>
      ))}
      {o && !o.lane && (
        <>
          <label>
            Replace movement from saved camera
            <select
              aria-label="Shot preset"
              value=""
              onChange={(e) =>
                patch({ keys: shotPreset(o.cam, e.target.value) })
              }
            >
              <option disabled value="">
                Choose camera move
              </option>
              {[
                "Push in",
                "Pull back",
                "Pan right",
                "Rise",
                "Orbit",
                "Overhead tilt",
                ...Object.keys(moves),
                "Hold still",
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <p>
            Recall a bookmark, then use Set camera to change the start of this
            shot.
          </p>
        </>
      )}
    </details>
  );
}

export function Flight({ p, items, stage, index, plan }) {
  const s = plan[index];
  if (!stage || !s || s.lane) return null;
  const a = Array.from({ length: 65 }, (_, i) => {
    const c = directorCamera(p, s.start + ((s.end - s.start) * i) / 64);
    const [x, y] = stage.project(c.x, c.y);
    return [x * 1000, y * 1000];
  });
  return (
    <svg
      className="flight"
      viewBox="0 0 1000 1000"
      preserveAspectRatio="none"
      aria-label="Camera centre path"
    >
      <polyline
        points={a.join(" ")}
        fill="none"
        stroke="#087984"
        strokeWidth="3"
        strokeDasharray="8 5"
        vectorEffect="non-scaling-stroke"
      />
      {a
        .filter((_, i) => !(i % 16))
        .map(([x, y], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={i === 4 ? 11 : 7}
            fill={i === 4 ? "#f89e37" : "#087984"}
            stroke="white"
            strokeWidth="2"
          />
        ))}
    </svg>
  );
}
export function PenKeys({ o, patch }) {
  const [at, At] = useState(50);
  const keys = o.penKeys || [];
  function set(show) {
    patch({
      penKeys: [
        ...keys.filter((k) => k.at !== at / 100),
        { at: at / 100, show },
      ].sort((a, b) => a.at - b.at),
    });
  }
  return (
    <details className="direction">
      <summary>Hand visibility during drawing</summary>
      <label>
        Stroke progress · {at}%
        <input
          aria-label="Stroke progress"
          type="range"
          min="0"
          max="99"
          value={at}
          onChange={(e) => At(+e.target.value)}
        />
      </label>
      <div className="row">
        <button onClick={() => set(false)}>Hide here</button>
        <button onClick={() => set(true)}>Show here</button>
      </div>
      {keys.map((k) => (
        <button
          key={k.at}
          title="Remove visibility key"
          onClick={() => patch({ penKeys: keys.filter((v) => v !== k) })}
        >
          {Math.round(k.at * 100)}% · {k.show ? "Show" : "Hide"} ×
        </button>
      ))}
      <p>Applies to this drawing. Select a visible hand below for Show keys.</p>
    </details>
  );
}

export function CameraTrack({ p, change, cam, cursor, total, recall }) {
  const [at, At] = useState(0),
    [cut, Cut] = useState(false),
    [bend, Bend] = useState(0),
    [easing, Easing] = useState("Smooth"),
    [curve, Curve] = useState([0.42, 0, 0.58, 1]);
  const keys = p.cameraCues || [];
  return (
    <details className="direction">
      <summary>Independent camera · {keys.length} keys</summary>
      <label>
        <input
          type="checkbox"
          checked={!!p.independentCamera}
          onChange={(e) => change({ independentCamera: e.target.checked })}
        />{" "}
        Use timed camera track
      </label>
      <p>
        Save the current view at a time in seconds. The first and last views
        hold beyond the keys. Disable this track to follow drawings again.
      </p>
      <label>
        Time in seconds
        <input
          aria-label="Camera seconds"
          type="number"
          min="0"
          max={total}
          step=".01"
          value={at}
          onChange={(e) => At(+e.target.value)}
        />
      </label>
      <button onClick={() => At(Math.floor(cursor * 100) / 100)}>
        Use playhead
      </button>
      <label>
        <input
          type="checkbox"
          checked={cut}
          onChange={(e) => Cut(e.target.checked)}
        />{" "}
        Cut to this view
      </label>
      {!cut && (
        <label>
          Path bend · {bend}%
          <input
            type="range"
            min="-60"
            max="60"
            value={bend}
            onChange={(e) => Bend(+e.target.value)}
          />
        </label>
      )}
      {!cut && (
        <>
          <label>
            Camera easing
            <select
              aria-label="Camera easing"
              value={easing}
              onChange={(e) => Easing(e.target.value)}
            >
              {["Smooth", "Linear", "Ease in", "Ease out", "Bézier"].map(
                (x) => (
                  <option key={x}>{x}</option>
                ),
              )}
            </select>
          </label>
          {easing === "Bézier" && (
            <div className="curve10">
              <svg viewBox="0 0 110 110" aria-label="Camera speed curve">
                <path d="M5 105L105 5" stroke="currentColor" opacity=".25" />
                <path
                  d={`M5 105 C${5 + 100 * curve[0]} ${105 - 100 * curve[1]}, ${5 + 100 * curve[2]} ${105 - 100 * curve[3]},105 5`}
                  stroke="#16ab95"
                  strokeWidth="3"
                  fill="none"
                />
              </svg>
              <div>
                {["Start X", "Start Y", "End X", "End Y"].map((label, i) => (
                  <label key={i}>
                    {label}
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step=".01"
                      value={curve[i]}
                      onChange={(e) =>
                        Curve(
                          curve.map((x, j) => (i === j ? +e.target.value : x)),
                        )
                      }
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
        </>
      )}
      <button
        disabled={at < 0 || at > total || !Number.isFinite(at)}
        onClick={() =>
          change({
            independentCamera: true,
            cameraCues: [
              ...keys.filter((c) => c.time !== at),
              { time: at, cam: { ...cam }, cut, bend, easing, curve },
            ].sort((a, b) => a.time - b.time),
          })
        }
      >
        Save timed view
      </button>
      <Route
        keys={keys}
        recall={recall}
        update={(cameraCues) => change({ cameraCues })}
      />
      {keys.map((k) => (
        <div className="row" key={k.time}>
          <button
            onClick={() => {
              At(k.time);
              Bend(k.bend || 0);
              Cut(!!k.cut);
              Easing(k.easing || "Smooth");
              Curve(k.curve || [0.42, 0, 0.58, 1]);
              recall(k.cam);
            }}
          >
            {k.time}s · {k.cut ? "Cut" : "Glide"}
          </button>
          <button
            title="Copy view to entered time"
            disabled={at < 0 || at > total || keys.some((c) => c.time === at)}
            onClick={() =>
              change({
                cameraCues: [...keys, { ...k, time: at }].sort(
                  (a, b) => a.time - b.time,
                ),
              })
            }
          >
            Copy
          </button>
          <button
            title="Remove timed view"
            onClick={() => change({ cameraCues: keys.filter((c) => c !== k) })}
          >
            ×
          </button>
        </div>
      ))}
    </details>
  );
}

function Route({ keys, recall, update }) {
  const drag = React.useRef(null);
  const [ghost, Ghost] = useState(null);

  if (keys.length < 2) return null;
  const path = keys.map(({ cam, bend = 0, cut }, i) => {
    const a = keys[i - 1]?.cam || cam;
    return {
      x: cam.x,
      y: cam.y,
      cx: (a.x + cam.x) / 2 - ((cam.y - a.y) * bend) / 50,
      cy: (a.y + cam.y) / 2 + ((cam.x - a.x) * bend) / 50,
      cut,
      cam,
    };
  });
  const xs = path.flatMap((k) => [k.x, k.cx]),
    ys = path.flatMap((k) => [k.y, k.cy]);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2,
    cy = (Math.max(...ys) + Math.min(...ys)) / 2,
    scale = Math.min(
      244 / Math.max(1600, Math.max(...xs) - Math.min(...xs)),
      96 / Math.max(800, Math.max(...ys) - Math.min(...ys)),
    );
  const pt = (x, y) =>
    [140 + (x - cx) * scale, 64 + (y - cy) * scale].join(" ");
  return (
    <figure className="route10">
      <svg
        viewBox="0 0 280 128"
        aria-label="Camera route"
        style={{ touchAction: "none" }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(
            e.currentTarget.getScreenCTM().inverse(),
          );
          drag.current.end = pt;
          Ghost(pt);
        }}
        onPointerCancel={() => {
          drag.current = null;
          Ghost(null);
        }}
        onPointerUp={() => {
          const g = drag.current;
          drag.current = null;
          Ghost(null);
          if (!g) return;
          const end = g.end || g.start,
            dx = end.x - g.start.x,
            dy = end.y - g.start.y;
          const cam = keys[g.i].cam;
          if (Math.hypot(dx, dy) < 2) {
            recall(cam);
            return;
          }
          const moved = {
            ...cam,
            x: cam.x + dx / scale,
            y: cam.y + dy / scale,
          };
          update(keys.map((k, j) => (j === g.i ? { ...k, cam: moved } : k)));
          recall(moved);
        }}
      >
        {path.slice(1).map((k, i) => (
          <path
            key={i}
            d={
              "M" +
              pt(path[i].x, path[i].y) +
              (k.cut ? " L" : " Q" + pt(k.cx, k.cy) + " ") +
              pt(k.x, k.y)
            }
            stroke={k.cut ? "#edaa54" : "#24baab"}
            strokeWidth="2"
            fill="none"
            strokeDasharray={k.cut ? "4 5" : ""}
          />
        ))}
        {path.map((k, i) => (
          <g
            key={i}
            transform={"translate(" + pt(k.x, k.y) + ")"}
            onPointerDown={(e) => {
              const svg = e.currentTarget.ownerSVGElement;
              svg.setPointerCapture(e.pointerId);
              drag.current = {
                i,
                start: new DOMPoint(e.clientX, e.clientY).matrixTransform(
                  svg.getScreenCTM().inverse(),
                ),
              };
            }}
            style={{ cursor: "pointer" }}
          >
            <title>{keys[i].time}s</title>
            <circle r="9" fill="#17445d" stroke="#7fded7" />
            <text y="3" fontSize="9" textAnchor="middle" fill="white">
              {i + 1}
            </text>
          </g>
        ))}
        {ghost && (
          <circle
            cx={ghost.x}
            cy={ghost.y}
            r={9}
            fill="#ffe08a"
            pointerEvents="none"
          />
        )}
      </svg>
      <figcaption>
        Drag to move camera centres · dashed lines indicate cuts
      </figcaption>
    </figure>
  );
}
