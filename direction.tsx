import React, { useState } from "react";
import { shotPreset } from "./pace";
import { cameraAt } from "./motion";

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

export function Flight({ items, stage, index, plan }) {
  const s = plan[index];
  if (!stage || !s || s.lane) return null;
  const a = Array.from({ length: 65 }, (_, i) => {
    const c = cameraAt(items, s.start + ((s.end - s.start) * i) / 64);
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
