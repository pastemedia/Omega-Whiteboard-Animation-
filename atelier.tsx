import { storyRig } from "./story-rig";
import { planStrokes, travelLength } from "./strokes";
import { presentationText } from "./interchange";
import { Storyboard } from "./workbench";
import React, { useState, useRef, useMemo, useEffect } from "react";
import { rig } from "./sketchbook.cjs";
import { parse, create, loadImage, uid } from "./engine";
import { channels, read, waveform, buffers } from "./audio";
const url = (s) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
const api = window.ink;
export function Cast({ catalog=[], o, patch, prefs, save, view, add, project }) {
  const [cfg, set] = useState(
    o?.actor || {
      ...rig.profile(0),
      mood: 0,
      endMood: -1,
      action: "Talking",
      sync: true,
      alive: true,
    },
  );
  const [loading, Loading] = useState(false);
  const [rigError, RigError] = useState("");
  const aliveRef = useRef(true);
  useEffect(
    () => () => {
      aliveRef.current = false;
    },
    [],
  );
  const story = useMemo(
    () => catalog.filter((a) => a.id.startsWith("story-cast-")),
    [catalog],
  );
  const storyGroups = useMemo(() => {
    const map = new Map();
    for (const a of story) {
      let arr = map.get(a.category);
      if (!arr) {
        arr = [];
        map.set(a.category, arr);
      }
      arr.push(a);
    }
    return Array.from(map.entries());
  }, [story]);
  const [progress, seek] = useState(0);
  const bones = useMemo(() => rig.pose(cfg, progress / 100), [cfg, progress]);
  const handles = [],
    drag = useRef(null);
  const svg = rig.character({ ...cfg, bones, handles }, cfg.action);
  const svgUrl = useMemo(() => url(svg), [svg]);
  const poses = cfg.poses || [];
  const setPose = (bones) =>
    set({
      ...cfg,
      poses: [
        ...poses.filter((k) => k.at !== progress / 100),
        { at: progress / 100, bones },
      ].sort((a, b) => a.at - b.at),
    });

  const actors = prefs.actors || [];
  const dirtyActor =
    !!o?.actor && JSON.stringify(cfg) !== JSON.stringify(o.actor);
  const matchedProfile = actors.find((a) => a.name === cfg.name);
  const field = (key, label, list, index = false) => (
    <label>
      {label}
      <select
        value={key === "eyewear" ? cfg[key] || "None" : cfg[key]}
        onChange={(e) =>
          set({ ...cfg, [key]: index ? +e.target.value : e.target.value })
        }
      >
        {list.map((s, i) => (
          <option key={s} value={index ? i : s}>
            {s}
          </option>
        ))}
      </select>
    </label>
  );
  const makeData = () => ({
    actor: cfg,
    name: cfg.name,
    svg: rig.character({ ...cfg, bones: rig.pose(cfg, 0) }, cfg.action),
    effect: "Instant",
  });
  return (
    <div className="scroll kit">
      <h2>Character studio</h2>
      <label>Story cast · articulated SVG
        <select aria-label="Story cast character" disabled={loading} value="" onChange={async e=>{
          const row=story.find(a=>a.id===e.target.value);
          if(!row)return;
          Loading(true);RigError("");
          try{
            const [source]=await api.art([row.id]);
            if(!aliveRef.current)return;
            set(storyRig(source,row.name));seek(0);
          }catch(err){if(aliveRef.current)RigError(err?.message||String(err))}finally{if(aliveRef.current)Loading(false)}
        }}>
          <option value="" disabled>{loading?"Loading…":"Load a pose…"}</option>
          {storyGroups.map(([cat, list])=>
            <optgroup key={cat} label={cat.split(" - ").pop()}>
              {list.map(a=><option value={a.id} key={a.id}>{a.name}</option>)}
            </optgroup>)}
        </select>
      </label>
      {rigError&&<p role="alert">{rigError}</p>}
      {cfg.cutout?.chains&&<small>Open Skeleton to drag wrists and ankles. Props stay fixed until attached.</small>}
      <Cutout {...{ cfg, set }} />
      <img className="portrait" src={svgUrl} />
      <label>
        Profile name
        <input
          value={cfg.name}
          onChange={(e) => set({ ...cfg, name: e.target.value })}
        />
      </label>
      <div className="row">
        <button
          onClick={() =>
            save({
              actors: [cfg, ...actors.filter((a) => a.name !== cfg.name)],
            })
          }
        >
          Save profile
        </button>
        <select
          aria-label="Load profile"
          value=""
          onChange={(e) => set(actors[+e.target.value])}
        >
          <option disabled value="">
            Profiles
          </option>
          {actors.map((a, i) => (
            <option value={i} key={i}>
              {a.name}
            </option>
          ))}
        </select>
        {matchedProfile && (
          <button
            title="Delete saved profile"
            onClick={() =>
              save({
                actors: actors.filter((a) => a.name !== cfg.name),
              })
            }
          >
            Delete profile
          </button>
        )}
      </div>
      <div className="row">
        <button
          className="primary"
          onClick={() =>
            add(
              create(
                cfg.name,
                {
                  ...makeData(),
                  w: cfg.cutout
                    ? (52600 * cfg.cutout.w) / cfg.cutout.h / view.zoom
                    : 48000 / view.zoom,
                  h: 52600 / view.zoom,
                  duration: 4,
                },
                view,
              ),
            )
          }
        >
          Add character
        </button>
        {o?.actor && <button onClick={() => patch(makeData())}>Apply</button>}
      </div>
      {dirtyActor && (
        <small role="status">
          Unsaved character edits — click Apply to update board
        </small>
      )}
      <details>
        <summary>Motion presets</summary>
        <p>
          Apply a gesture to the selected action. This replaces existing joint
          keys.
        </p>
        <label>
          Performance
          <select
            value=""
            onChange={(e) => {
              const phases = [
                [
                  [0.15, { Head: -7, RightShoulder: -48, RightElbow: -54 }],
                  [0.31, { Head: -4, RightShoulder: -48, RightElbow: -80 }],
                  [0.47, { Head: 4, RightShoulder: -48, RightElbow: -48 }],
                  [0.65, { Head: 1, RightShoulder: -48, RightElbow: -74 }],
                  [0.82, { Head: -3, RightShoulder: -36, RightElbow: -44 }],
                ],
                [
                  [0.2, { Head: -9, LeftElbow: 28, RightElbow: -13 }],
                  [0.42, { Head: -13, LeftShoulder: 35, LeftElbow: 35 }],
                  [0.63, { Head: 11, RightShoulder: -36, RightElbow: -28 }],
                  [0.84, { Head: 5, RightElbow: -14 }],
                ],
                [
                  [0.18, { Head: -6, RightElbow: -20 }],
                  [0.33, { Head: 15, RightElbow: -62, RightShoulder: -35 }],
                  [0.66, { Head: 12, RightElbow: -57, RightShoulder: -38 }],
                  [0.81, { Head: -6, RightElbow: -22 }],
                ],
                [
                  [0.13, { Head: 5, LeftElbow: 22, RightElbow: -24 }],
                  [
                    0.39,
                    {
                      Head: -8,
                      LeftShoulder: 36,
                      RightShoulder: -36,
                      LeftElbow: 40,
                      RightElbow: -40,
                    },
                  ],
                  [
                    0.63,
                    {
                      Head: 6,
                      LeftShoulder: 33,
                      RightShoulder: -33,
                      LeftElbow: 35,
                      RightElbow: -35,
                    },
                  ],
                  [0.87, { Head: -4, LeftElbow: 12, RightElbow: -12 }],
                ],
              ][+e.target.value];
              set({
                ...cfg,
                poses: [
                  { at: 0, bones: {} },
                  ...phases.map(([at, bones]) => ({ at, bones })),
                  { at: 1, bones: {} },
                ],
              });
            }}
          >
            <option disabled value="">
              Choose a sequence
            </option>
            {[
              "Wave twice",
              "Compare two sides",
              "Consider an idea",
              "Welcome the audience",
            ].map((title, i) => (
              <option value={i} key={title}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <select
          aria-label="Gesture preset"
          value=""
          onChange={(e) => {
            const [motion, intensity] = e.target.value.split(":").map(Number);
            const frame = [
              { Head: 14 },
              { Head: -15 },
              { LeftShoulder: 26, RightShoulder: -26 },
              { LeftElbow: 48, RightElbow: -48 },
              { RightShoulder: -36, RightElbow: -23 },
              { LeftShoulder: 36, LeftElbow: 23 },
              { Head: 8, RightElbow: 20, LeftElbow: -20 },
              { LeftHip: 13, LeftKnee: -26, RightShoulder: -20 },
              { RightHip: -13, RightKnee: 26, LeftShoulder: 20 },
              { Head: -8, LeftShoulder: -14, RightShoulder: 14 },
            ][motion];
            set({
              ...cfg,
              poses: [
                { at: 0, bones: {} },
                {
                  at: 0.36,
                  bones: Object.fromEntries(
                    Object.entries(frame).map(([k, v]) => [
                      k,
                      v * [0.55, 1, 1.4][intensity],
                    ]),
                  ),
                },
                { at: 0.75, bones: {} },
                { at: 1, bones: {} },
              ],
            });
          }}
        >
          <option disabled value="">
            Select a gesture
          </option>
          {[
            "Lean right",
            "Lean left",
            "Open arms",
            "Gather",
            "Reach right",
            "Reach left",
            "Explain",
            "Step left",
            "Step right",
            "Settle",
          ].flatMap((a, i) =>
            ["gentle", "regular", "bold"].map((b, j) => (
              <option value={i + ":" + j} key={i + ":" + j}>
                {a} · {b}
              </option>
            )),
          )}
        </select>
      </details>
      <details>
        <summary>Gesture library</summary>
        <p>
          Reuse the current joint animation on another character. Blend keeps
          half of each movement.
        </p>
        <button
          disabled={!poses.length}
          onClick={() =>
            save({
              gestures: [
                ...(prefs.gestures || []),
                {
                  name:
                    (cfg.name || "Pose") +
                    " · " +
                    ((prefs.gestures?.length || 0) + 1),
                  poses,
                },
              ],
            })
          }
        >
          Save joint motion
        </button>
        {(prefs.gestures || []).map((motion, i) => (
          <div key={i}>
            <strong>{motion.name}</strong>
            <div className="row">
              <button onClick={() => set({ ...cfg, poses: motion.poses })}>
                Use
              </button>
              <button
                onClick={() => set({ ...cfg, poses: rig.blend(cfg, motion) })}
              >
                Blend
              </button>
              <button
                title="Delete saved gesture"
                onClick={() =>
                  save({ gestures: prefs.gestures.filter((_, j) => i !== j) })
                }
              >
                ×
              </button>
            </div>
          </div>
        ))}
      </details>
      <details className="joints">
        <summary>Skeleton · {poses.length} keys</summary>
        <p>
          Choose a time, then adjust a joint to key the pose. Add or apply the
          character to keep changes.
        </p>
        <label>
          Pose at {progress}%
          <input
            type="range"
            aria-label="Pose time"
            min="0"
            max="100"
            value={progress}
            onChange={(e) => seek(+e.target.value)}
          />
        </label>
        <svg
          className="poseCanvas"
          viewBox={cfg.cutout ? "0 0 "+cfg.cutout.w+" "+cfg.cutout.h : "-110 -55 230 252"}
          style={{touchAction:"none"}}
          aria-label="Pose canvas"
          onPointerMove={(e) => {
            if (!drag.current) return;
            const ctm = e.currentTarget.getScreenCTM();
            if (!ctm) return;
            const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(
              ctm.inverse(),
            );
            setPose({ ...bones, ...rig.solve(drag.current, [pt.x, pt.y]) });
          }}
          onLostPointerCapture={() => (drag.current = null)}
        >
          <image href={svgUrl} x={cfg.cutout?0:-110} y={cfg.cutout?0:-55} width={cfg.cutout?.w||230} height={cfg.cutout?.h||252} />
          {handles.map((h, i) => (
            <circle
              key={i}
              cx={h.tip[0]}
              cy={h.tip[1]}
              r={cfg.cutout?19:10}
              fill="#04a69188"
              stroke="#135960"
              onPointerDown={(e) => {
                drag.current = h;
                e.currentTarget.ownerSVGElement.setPointerCapture(e.pointerId);
              }}
            />
          ))}
        </svg>
        <small>
          Drag wrists and ankles to pose the character. Apply to keep changes.
        </small>
        <button
          onClick={() => {
            set({
              ...cfg,
              action: "Standing",
              poses: [0, 0.25, 0.5, 0.75, 1].map((at, i) => ({
                at,
                bones: {
                  RightShoulder: [0, -30, -50, -30, 0][i],
                  RightElbow: [0, -40, -80, -40, 0][i],
                  Head: [0, 6, 2, 6, 0][i],
                },
              })),
            });
            seek(0);
          }}
        >
          Reach and return
        </button>
        <div className="keyList">
          {poses.map((k) => (
            <button key={k.at} onClick={() => seek(Math.round(k.at * 100))}>
              {Math.round(k.at * 100)}%
            </button>
          ))}
        </div>
        <div className="row">
          <button onClick={() => setPose(bones)}>Key pose</button>
          <button onClick={() => setPose({})}>Neutral</button>
          <button
            onClick={() =>
              set({
                ...cfg,
                poses: poses.filter((k) => k.at !== progress / 100),
              })
            }
          >
            Delete key
          </button>
        </div>
        {[
          "Head",
          ...["Shoulder", "Elbow", "Hip", "Knee"].flatMap((j) =>
            ["Left", "Right"].map((s) => s + j),
          ),
        ].map((j) => (
          <label key={j}>
            {j.replace(/(Left|Right)/, "$1 ")} {Math.round(bones[j] || 0)}°
            <input
              type="range"
              aria-label={j}
              min={j === "Head" ? -40 : -120}
              max={j === "Head" ? 40 : 120}
              value={bones[j] || 0}
              onChange={(e) => setPose({ ...bones, [j]: +e.target.value })}
            />
          </label>
        ))}
      </details>
      {!cfg.cutout && (
        <details>
          <summary>Acting cues</summary>
          <label>
            Look at
            <select
              value={cfg.target || ""}
              onChange={(e) => set({ ...cfg, target: e.target.value })}
            >
              <option value="">Manual gaze</option>
              {project.items
                .filter((v) => v !== o)
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Breathing
            <input
              type="range"
              min="0"
              max="2"
              step=".1"
              value={cfg.breathe || 0}
              onChange={(e) => set({ ...cfg, breathe: +e.target.value })}
            />
          </label>
          <p>
            Choose a time in Skeleton. Set an expression and optional mouth
            shape for this portion of the clip.
          </p>
          <select
            aria-label="Mouth override"
            value={cfg.override || ""}
            onChange={(e) => set({ ...cfg, override: e.target.value })}
          >
            <option value="">Automatic lips</option>
            {[..."XABCDEFGH"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <button
            onClick={() =>
              set({
                ...cfg,
                acting: [
                  ...(cfg.acting || []).filter((k) => k.at !== progress / 100),
                  {
                    at: progress / 100,
                    mood: cfg.mood,
                    viseme: cfg.override || "",
                  },
                ].sort((a, b) => a.at - b.at),
              })
            }
          >
            Key expression at {progress}%
          </button>
          {(cfg.acting || []).map((k) => (
            <button
              key={k.at}
              onClick={() =>
                set({ ...cfg, acting: cfg.acting.filter((x) => x !== k) })
              }
            >
              Remove {k.at * 100}% · {rig.moods[k.mood]} {k.viseme}
            </button>
          ))}
        </details>
      )}
      {cfg.cutout ? (
        <p>
          Articulated SVG &amp; Story cast figures use Skeleton and Motion
          presets above.
        </p>
      ) : (
        <>
          <div className="fields">
            <label>
              <input
                type="checkbox"
                checked={!!cfg.gait}
                onChange={(e) => set({ ...cfg, gait: e.target.checked })}
              />{" "}
              Level stance for Walking
            </label>
            {field("action", "Activity", rig.actions)}
            {field("leftProp", "Hold in left hand", [
              "None",
              "Pen",
              "Flag",
              "Phone",
              "Book",
              "Microphone",
            ])}
            {Object.entries({
              tempo: ["Motion speed", 0.25, 3, 1],
              sway: ["Head sway", 0, 12, 0],
              emotionAt: ["Expression change", 0, 1, 0.6],
            }).map(([key, [title, min, max, def]]) => (
              <label key={key}>
                {title} <output>{cfg[key] ?? def}</output>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={0.05}
                  value={cfg[key] ?? def}
                  onChange={(e) => set({ ...cfg, [key]: +e.target.value })}
                />
              </label>
            ))}
            {field("prop", "Hold in right hand", [
              "None",
              "Pen",
              "Flag",
              "Phone",
              "Book",
              "Microphone",
            ])}
            {field("gesture", "Gesture", ["Auto", "Point", "Open"])}
            <label>
              Speaker
              <select
                value={cfg.speaker || ""}
                onChange={(e) => set({ ...cfg, speaker: e.target.value })}
              >
                <option value="">Any voice</option>
                {channels(project)
                  .filter((t) => t.role === "Voice")
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={!!cfg.alive}
                onChange={(e) => set({ ...cfg, alive: e.target.checked })}
              />
              Blink and glance
            </label>
            <label>
              Gaze
              <input
                type="range"
                min="-3"
                max="3"
                value={cfg.gaze || 0}
                onChange={(e) => set({ ...cfg, gaze: +e.target.value })}
              />
            </label>
            <label>
              Head size
              <input
                type="range"
                min=".8"
                max="1.16"
                step=".02"
                value={cfg.headScale || 1}
                onChange={(e) => set({ ...cfg, headScale: +e.target.value })}
              />
            </label>
            {field("age", "Age", ["Child", "Adult", "Senior"])}
            {field(
              "base",
              "Face",
              rig.cast.map((a) => a[0]),
              true,
            )}
            {field(
              "haircut",
              "Hair",
              [
                "Bun",
                "Curls",
                "Braids",
                "Cap",
                "Headscarf",
                "Short",
                "Silver bun",
                "Turban",
              ],
              true,
            )}
            {field(
              "outfit",
              "Clothing",
              [
                "Collar",
                "Stripes",
                "Overalls",
                "Star",
                "Border",
                "Pocket",
                "Buttons",
                "Tie",
              ],
              true,
            )}
            {field("eyewear", "Eyewear", ["None", "Round", "Square"])}
            {field("details", "Face details", [
              "None",
              "Freckles",
              "Moustache",
            ])}
            {field("uniform", "Workwear", ["None", "Clinic", "Studio", "Site"])}
            {field("shoes", "Shoes", ["White", "Ink", "Gold", "Coral", "Mint"])}
            {field("mood", "Expression", rig.moods, true)}
          </div>
          <label>
            Expression at {Math.round((cfg.emotionAt ?? 0.6) * 100)}%
            <select
              value={cfg.endMood}
              onChange={(e) => set({ ...cfg, endMood: +e.target.value })}
            >
              <option value="-1">Keep expression</option>
              {rig.moods.map((s, i) => (
                <option key={s} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <div className="row">
            {["skin", "shirt", "hair"].map((k) => (
              <label key={k}>
                {k}
                <input
                  type="color"
                  value={cfg[k]}
                  onChange={(e) => set({ ...cfg, [k]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <label>
            <input
              type="checkbox"
              checked={!!cfg.traditional}
              onChange={() => set({ ...cfg, traditional: !cfg.traditional })}
            />{" "}
            Woven sash and wrap
          </label>
          <label>
            <input
              type="checkbox"
              checked={cfg.sync}
              onChange={() => set({ ...cfg, sync: !cfg.sync })}
            />{" "}
            Sync mouth to Voice cues or volume
          </label>
        </>
      )}
      <p>
        Walking and Talking animate during playback. Add a movement preset to
        travel across the board.
      </p>
    </div>
  );
}
import { jumps } from "./strokes";
export function StrokeEditor({ o, patch, close }) {
  const geom = React.useMemo(() => (o.svg ? parse(o.svg) : null), [o.svg]);
  const bgUrl = React.useMemo(
    () => (o.svg ? url(o.svg) : o.image),
    [o.svg, o.image],
  );
  const [rows, setRowsRaw] = useState(geom?.paths || []),
    [sel, S] = useState(0),
    [route, R] = useState(o.route || []),
    [strokes, setStrokes] = useState(o.route?.length ? [o.route.length] : []),
    [orderDirty, setOrderDirty] = useState(false),
    [brush, B] = useState(o.brush || 0.18),
    [mode, M] = useState(geom ? "Order" : "Reveal");
  const setRows = (next) => {
    setOrderDirty(true);
    setRowsRaw(next);
  };
  const [clean, Clean] = useState(false),
    [scan, Scan] = useState(false);
  const [showLifts, Lifts] = useState(false),
    [playing, Play] = useState(false);
  const links = React.useMemo(
    () => (showLifts ? jumps(rows) : []),
    [rows, showLifts],
  );
  const longest = links.reduce(
    (a, b) => (a && a.length >= b.length ? a : b),
    null,
  );
  const original = React.useMemo(
    () => (o.pathSource ? parse(o.pathSource) : null),
    [o.pathSource],
  );
  function alter(obj) {
    setRows(rows.map((r, i) => (i === sel ? { ...r, ...obj } : r)));
  }
  React.useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(
      () => {
        if (sel >= rows.length - 1) Play(false);
        else S(sel + 1);
      },
      Math.max(80, Math.min(800, (rows[sel].len / rows[sel].speed) * 2)),
    );
    return () => clearTimeout(timer);
  }, [playing, rows, sel]);
  const sourceTravel = React.useMemo(
    () => Math.round(travelLength(geom?.paths || [])),
    [geom],
  );
  const travel = React.useMemo(() => Math.round(travelLength(rows)), [rows]);
  const drawing = useRef(false);
  function move(to) {
    if (to < 0 || to >= rows.length) return;
    const list = rows.slice();
    list.splice(to, 0, ...list.splice(sel, 1));
    setRows(list);
    S(to);
  }
  function point(e) {
    const b = e.currentTarget.getBoundingClientRect();
    return [
      Math.max(0, Math.min(1, (e.clientX - b.x) / b.width)),
      Math.max(0, Math.min(1, (e.clientY - b.y) / b.height)),
    ];
  }
  function apply() {
    let svg = o.svg;
    if (geom) {
      const root = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg",
      );
      root.setAttribute("viewBox", "0 0 " + geom.w + " " + geom.h);
      for (const r of rows) {
        const path = r.node.cloneNode();
        for (const [key, value] of Object.entries({
          stroke: r.stroke,
          fill: r.fill,
          "fill-rule": r.rule,
          "stroke-width": r.width,
          opacity: r.opacity,
          "fill-opacity": r.fillAlpha ?? 1,
          "stroke-dasharray": r.dash?.join(" ") || "none",
          "data-layer": r.layer || "",
          "data-fixed": +!!r.fixed,
          "data-speed": r.speed || 1,
          "data-reverse": +r.backwards,
        }))
          path.setAttribute(key, String(value));
        root.append(path);
      }
      svg = new XMLSerializer().serializeToString(root);
    }
    patch({
      svg,
      pathSource: geom ? o.pathSource || o.svg : undefined,
      route: mode === "Reveal" ? route : orderDirty ? [] : o.route || [],
      brush,
      effect: "Draw",
    });
    close();
  }
  return (
    <div className="modal">
      <div className="hub" role="dialog" aria-modal="true" aria-label="Drawing paths">
        <div className="row">
          <h2>Drawing paths</h2>
          {geom && (
            <button
              className={mode === "Order" ? "active" : ""}
              onClick={() => M("Order")}
            >
              Stroke order
            </button>
          )}
          <button
            className={mode === "Reveal" ? "active" : ""}
            onClick={() => {
              Play(false);
              M("Reveal");
            }}
          >
            Custom reveal
          </button>
        </div>
        <div className="pathGrid">
          <div className="pathStage">
            <svg
              style={{ aspectRatio: o.w + "/" + o.h }}
              viewBox="0 0 1 1"
              preserveAspectRatio="none"
              onPointerDown={(e) => {
                if (mode === "Reveal") {
                  drawing.current = true;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  R((prev) => [...prev, point(e)]);
                  setStrokes((prev) => [...prev, 1]);
                }
              }}
              onPointerMove={(e) => {
                if (drawing.current) {
                  const pt = point(e);
                  R((prev) => [...prev, pt]);
                  setStrokes((prev) =>
                    prev.length
                      ? [...prev.slice(0, -1), prev.at(-1) + 1]
                      : [1],
                  );
                }
              }}
              onPointerUp={() => (drawing.current = false)}
              onPointerCancel={() => (drawing.current = false)}
              onLostPointerCapture={() => (drawing.current = false)}
            >
              {mode === "Order" ? (
                <g transform={"scale(" + 1 / geom.w + " " + 1 / geom.h + ")"}>
                  {rows.map((a, i) => (
                    <path
                      key={i}
                      d={a.d}
                      visibility={scan && i > sel ? "hidden" : "visible"}
                      stroke={sel === i ? "#f44" : a.stroke}
                      strokeWidth={
                        sel === i ? Math.max(a.width, geom.w / 120) : a.width
                      }
                      fill={a.fill}
                      onClick={() => S(i)}
                    />
                  ))}
                  {links.map(({ x1, x2, y1, y2, index }) => (
                    <line
                      key={index}
                      {...{ x1, x2, y1, y2 }}
                      pointerEvents="none"
                      stroke={index === sel ? "#e53252" : "#00889b"}
                      strokeDasharray="4 3"
                      strokeWidth={index === sel ? 3 : 1.6}
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                </g>
              ) : (
                <>
                  <image
                    href={bgUrl}
                    width="1"
                    height="1"
                    preserveAspectRatio="none"
                  />
                  <polyline
                    points={route.join(" ")}
                    fill="none"
                    stroke="#009c86"
                    opacity=".45"
                    strokeLinecap="round"
                    strokeWidth={brush * Math.min(1, o.h / o.w)}
                  />
                </>
              )}
            </svg>
          </div>
          <div className="kit">
            {mode === "Order" ? (
              <>
                {rows[sel]?.layer && <details>
                  <summary>Layer · {rows[sel].layer}</summary>
                  <select aria-label="Stroke layer" value={rows[sel].layer} onChange={e=>S(rows.findIndex(r=>r.layer===e.target.value))}>
                    {Array.from(new Set(rows.map(r=>r.layer).filter(Boolean))).map(layer=><option key={layer}>{layer}</option>)}
                  </select>
                  <button onClick={()=>setRows(rows.map(r=>r.layer===rows[sel].layer?{...r,fixed:!rows[sel].fixed}:r))}>{rows[sel].fixed?"Unlock layer":"Protect layer"}</button>
                  <button onClick={()=>setRows(rows.map(r=>r.layer===rows[sel].layer?{...r,speed:rows[sel].speed}:r))}>Copy speed to layer</button>
                </details>}
                <select
                  size={5}
                  aria-label="Stroke sequence"
                  value={sel}
                  onChange={(e) => S(+e.target.value)}
                >
                  {rows.map((p, i) => (
                    <option key={i} value={i}>
                      {p.fixed ? "◆ " : ""}
                      {i + 1} · {Math.round(p.len)} units{" "}
                      {p.backwards ? "←" : "→"}
                    </option>
                  ))}
                </select>
                <div className="row">
                  <button onClick={() => move(sel - 1)}>Earlier</button>
                  <button onClick={() => move(sel + 1)}>Later</button>
                </div>
                <button
                  onClick={() =>
                    setRows(
                      rows.map((a, i) =>
                        i === sel ? { ...a, backwards: !a.backwards } : a,
                      ),
                    )
                  }
                >
                  Reverse stroke
                </button>
                {rows[sel] && (
                  <label>
                    Stroke speed · {rows[sel].speed.toFixed(1)}×
                    <input
                      type="range"
                      aria-label="Stroke speed"
                      min=".1"
                      max="10"
                      step=".1"
                      value={rows[sel].speed}
                      onChange={(e) =>
                        setRows(
                          rows.map((a, i) =>
                            i === sel ? { ...a, speed: +e.target.value } : a,
                          ),
                        )
                      }
                    />
                  </label>
                )}
                {rows[sel] && (
                  <>
                    <label>
                      Line weight · {rows[sel].width.toFixed(2)}
                      <input
                        type="range"
                        aria-label="Line weight"
                        disabled={rows[sel].stroke === "none"}
                        min=".1"
                        step=".1"
                        max={Math.max(20, geom.w / 12, rows[sel].width)}
                        value={rows[sel].width}
                        onChange={(e) => alter({ width: +e.target.value })}
                      />
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={!!rows[sel].fixed}
                        onChange={(e) => alter({ fixed: e.target.checked })}
                      />{" "}
                      Keep this stroke in place during planning
                    </label>
                    <div className="row">
                      <button
                        onClick={() => {
                          if (!playing) {
                            S(0);
                            Scan(true);
                          }
                          Play(!playing);
                        }}
                      >
                        {playing ? "Pause sequence" : "Play sequence"}
                      </button>
                      <button
                        disabled={!original}
                        onClick={() => {
                          Play(false);
                          S(0);
                          setRows(original.paths);
                        }}
                      >
                        Restore original
                      </button>
                    </div>
                    <label>
                      <input
                        type="checkbox"
                        checked={showLifts}
                        onChange={(e) => Lifts(e.target.checked)}
                      />{" "}
                      Show pen travel
                    </label>
                    {longest && (
                      <button onClick={() => S(longest.index)}>
                        Longest jump · {Math.round(longest.length)} units
                      </button>
                    )}
                  </>
                )}
                <label>
                  <input
                    type="checkbox"
                    checked={scan}
                    onChange={(e) => Scan(e.target.checked)}
                  />{" "}
                  Show through selected stroke
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={clean}
                    onChange={(e) => Clean(e.target.checked)}
                  />{" "}
                  Drop exact duplicate lines
                </label>
                <div className="row">
                  <button
                    className="primary"
                    onClick={() => {
                      setRows(planStrokes(rows, clean));
                      S(0);
                    }}
                  >
                    Plan strokes
                  </button>
                  <button
                    onClick={() => {
                      setRows(geom.paths);
                      S(0);
                    }}
                  >
                    Reset paths
                  </button>
                </div>
                <small>
                  Pen travel · {sourceTravel} → {travel} units · {rows.length}{" "}
                  paths
                </small>
                <small>
                  Planning preserves filled shapes. Applying the order replaces
                  a custom reveal.
                </small>
              </>
            ) : (
              <>
                <p>
                  Draw over the areas you want to reveal in order. Cover the
                  entire image to avoid a jump at the end.
                </p>
                <label>
                  Brush width
                  <input
                    type="range"
                    min=".01"
                    max="1"
                    step=".01"
                    value={brush}
                    onChange={(e) => B(+e.target.value)}
                  />
                </label>
                <div className="row">
                  <button
                    disabled={!strokes.length}
                    onClick={() => {
                      const drop = strokes.at(-1) || 0;
                      setStrokes((prev) => prev.slice(0, -1));
                      R((prev) => prev.slice(0, Math.max(0, prev.length - drop)));
                    }}
                  >
                    Undo stroke
                  </button>
                  <button
                    onClick={() => {
                      R([]);
                      setStrokes([]);
                    }}
                  >
                    Clear route
                  </button>
                </div>
                <small>{route.length} points</small>
              </>
            )}
          </div>
        </div>
        <div className="row">
          <button onClick={close}>Cancel</button>
          <button className="primary" onClick={apply}>
            Apply paths
          </button>
        </div>
      </div>
    </div>
  );
}
export function WaveEdit({ t, update }) {
  const [range, set] = useState([0, 1]),
    anchor = useRef(null);
  const buf = buffers.get(t.src);
  if (!buf || !(buf.duration > 0)) return null;
  const duration = buf.duration;
  function pos(e) {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - r.x) / r.width));
  }
  return (
    <>
      <svg
        aria-label="Select waveform range"
        className="trimWave"
        viewBox={[
          (220 * t.trim) / duration,
          0,
          (220 * t.length) / duration,
          44,
        ].join(" ")}
        preserveAspectRatio="none"
        onPointerDown={(e) => {
          anchor.current = pos(e);
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (anchor.current != null)
            set([anchor.current, pos(e)].sort((a, b) => a - b));
        }}
        onPointerUp={() => (anchor.current = null)}
        onPointerCancel={() => (anchor.current = null)}
      >
        <path d={waveform(t.src)} stroke="#60e1c5" />
        <rect
          x={(220 * (t.trim + t.length * range[0])) / duration}
          y="0"
          width={(220 * t.length * (range[1] - range[0])) / duration}
          height="44"
          fill="#74facb44"
        />
      </svg>
      <button
        disabled={range[1] - range[0] < 0.001 || range[1] - range[0] === 1}
        onClick={() => {
          update({
            trim: t.trim + range[0] * t.length,
            start: t.start + range[0] * t.length,
            length: (range[1] - range[0]) * t.length,
          });
          set([0, 1]);
        }}
      >
        Trim to selection · {((range[1] - range[0]) * t.length).toFixed(2)}s
      </button>
    </>
  );
}
export const Local = React.memo(function Local({
  actors,
  catalog,
  p,
  change,
  add,
  view,
  voice,
  text,
  busy,
  status,
}) {
  const [speakers, Speakers] = useState([]),
    [speaker, Speaker] = useState(""),
    [rate, Rate] = useState(0),
    [lexicon, Lexicon] = useState("");
  function narration() {
    return lexicon.split("\n").reduce((s, line) => {
      const [word, sound] = line.split("=").map((t) => t.trim());
      return word && sound ? s.split(word).join(sound) : s;
    }, draft);
  }
  const [draft, D] = useState(""),
    [lang, L] = useState("Detect"),
    [track, T] = useState(0),
    [result, C] = useState([]);
  const sounds = channels(p);
  async function work(name, fn) {
    if (busy) return;
    status(name + "…");
    try {
      await fn();
    } catch (err) {
      window.dispatchEvent(
        new CustomEvent("inktrail-notice", {
          detail: err?.message || String(err),
        }),
      );
    } finally {
      status("");
    }
  }
  async function photo(e, task) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    await work("Processing image", async () => {
      const data = await api.offline(task, await read(file));
      if (task === "writing") {
        D(data);
        return;
      }
      const img = await loadImage(data),
        w = 56000 / view.zoom;
      add(
        create(
          "Portrait",
          { image: data, w, h: (w * img.height) / img.width },
          view,
        ),
      );
    });
  }
  async function captions() {
    const t = sounds[track];
    const buf = buffers.get(t?.src);
    if (!buf || !(t.length > 0)) throw Error("Audio source has not loaded");
    const ctx = new OfflineAudioContext(1, Math.ceil(16000 * t.length), 16000),
      source = ctx.createBufferSource();
    source.buffer = buf;
    source.connect(ctx.destination);
    source.start(0, t.trim, t.length);
    const a = await ctx.startRendering();
    const parts = await api.offline("captions", a.getChannelData(0), lang);
    C(
      parts
        .filter((x) => x.text.trim())
        .map(({ text, timestamp: [s, e] }) => ({
          start: t.start + (s || 0),
          end: t.start + Math.min(t.length, e || t.length),
          text: text.trim(),
        })),
    );
  }
  return (
    <div className="scroll kit">
      <h2>Offline studio</h2>
      {busy && <strong role="status">{busy}</strong>}
      <p>Local models run on your CPU. Review their results before use.</p>
      <textarea
        aria-label="Script draft"
        rows={6}
        placeholder="Enter a short topic or script"
        value={draft}
        onChange={(e) => D(e.target.value)}
      />
      <label className="file">
        Import slide text or script
        <input
          type="file"
          accept=".pptx,.docx,.txt,.md"
          onChange={async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            e.target.value = "";
            const script = /\.(pptx|docx)$/i.test(file.name)
              ? await presentationText(file)
              : await file.text();
            D((prev) => [prev, script].filter(Boolean).join("\n"));
          }}
        />
      </label>
      <Storyboard
        {...{ actors, draft, p, catalog, change, view, work, busy }}
      />
      <button
        disabled={!!busy || !draft.trim()}
        onClick={() =>
          work("Drafting", async () => D(await api.offline("script", draft)))
        }
      >
        Draft a script
      </button>
      <button disabled={!draft.trim()} onClick={() => text(draft)}>
        Add text to board
      </button>
      <details>
        <summary>Voice and pronunciation</summary>
        <button
          disabled={!!busy}
          onClick={() =>
            work("Checking local voices", async () =>
              Speakers(await api.offline("voices")),
            )
          }
        >
          List installed voices
        </button>
        <select
          aria-label="Narrator"
          value={speaker}
          onChange={(e) => Speaker(e.target.value)}
        >
          <option value="">Windows default</option>
          {speakers.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <label>
          Speaking rate {rate}
          <input
            type="range"
            min="-10"
            max="10"
            value={rate}
            onChange={(e) => Rate(+e.target.value)}
          />
        </label>
        <textarea
          placeholder="One per line, e.g. SVG = S V G"
          aria-label="Pronunciation substitutions"
          value={lexicon}
          onChange={(e) => Lexicon(e.target.value)}
        />
      </details>
      <button
        disabled={!!busy || !draft.trim()}
        onClick={() =>
          work("Creating narration", async () =>
            voice(
              new File(
                [
                  await api.offline("voice", narration(), {
                    name: speaker,
                    rate,
                  }),
                ],
                "Windows narration.wav",
                { type: "audio/wav" },
              ),
              "voice",
            ),
          )
        }
      >
        Speak with Windows voice
      </button>
      <h3>Images</h3>
      {["writing", "portrait"].map((k) => (
        <label key={k} className="file">
          {k === "writing"
            ? "Read handwritten line"
            : "Remove portrait background"}
          <input
            type="file"
            disabled={!!busy}
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => photo(e, k)}
          />
        </label>
      ))}
      <h3>Multilingual captions</h3>
      {sounds.length ? (
        <>
          <select
            aria-label="Transcription source"
            value={track}
            onChange={(e) => T(+e.target.value)}
          >
            {sounds.map((t, i) => (
              <option value={i} key={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Spoken language"
            value={lang}
            onChange={(e) => L(e.target.value)}
          >
            {[
              "Detect",
              "English",
              "Hindi",
              "Bengali",
              "Tamil",
              "Telugu",
              "Marathi",
              "Urdu",
              "French",
              "Spanish",
              "German",
              "Japanese",
              "Chinese",
              "Korean",
              "Portuguese",
              "Arabic",
              "Russian",
              "Italian",
            ].map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
          <button
            disabled={!!busy || !sounds[track]}
            onClick={() => work("Transcribing", captions)}
          >
            Transcribe locally
          </button>
          {result.map((a, i) => (
            <textarea
              key={i}
              value={a.text}
              onChange={(e) =>
                C(
                  result.map((x, j) =>
                    i === j ? { ...x, text: e.target.value } : x,
                  ),
                )
              }
            />
          ))}
          {!!result.length && (
            <button
              className="primary"
              onClick={() => change({ captions: result })}
            >
              Replace board captions
            </button>
          )}
        </>
      ) : (
        <p>Add a recording or import an audio track first.</p>
      )}
    </div>
  );
});

function Cutout({ cfg, set }) {
  const [suggest, Suggest] = useState(false);
  const [joint, J] = useState("Head"),
    [pivot, P] = useState(false),
    [active, A] = useState(0);
  const model = cfg.cutout;
  const bones = [
    "Fixed",
    "Head",
    "LeftShoulder",
    "LeftElbow",
    "RightShoulder",
    "RightElbow",
    "LeftHip",
    "LeftKnee",
    "RightHip",
    "RightKnee",
  ];
  function update(values) {
    set({ ...cfg, cutout: { ...model, ...values } });
  }
  return (
    <details>
      <summary>Rig a layered SVG</summary>
      <p>
        Auto-assign layers named Head, LeftShoulder, RightElbow, LeftHip or
        RightKnee, using either side. Check estimated pivots after loading.
      </p>
      <label>
        <input
          type="checkbox"
          checked={suggest}
          onChange={(e) => Suggest(e.target.checked)}
        />{" "}
        Estimate unlabelled joints on upright figures
      </label>
      <label className="file">
        Load character SVG
        <input
          type="file"
          accept=".svg"
          onChange={async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            e.target.value = "";
            try {
              const { paths, w, h } = parse(await file.text());
              if (paths.length > 600)
                throw Error("Use up to 600 paths in a cutout");
              const joints = paths.map((q) => {
                const known = bones.find(
                  (k) => k.toLowerCase() === q.jointName,
                );
                if (known || !suggest) return known || "Fixed";
                let xs = [],
                  ys = [];
                for (let n = 0; n <= 16; n++) {
                  const pt = q.node.getPointAtLength((q.len * n) / 16);
                  xs.push(pt.x / w);
                  ys.push(pt.y / h);
                }
                if (
                  Math.max(...ys) - Math.min(...ys) > 0.46 ||
                  Math.max(...xs) - Math.min(...xs) > 0.62
                )
                  return "Fixed";
                const x = (Math.max(...xs) + Math.min(...xs)) / 2,
                  y = (Math.min(...ys) + Math.max(...ys)) / 2;
                const side = x < 0.5 ? "Left" : "Right";
                if (y < 0.28 && Math.abs(x - 0.5) < 0.26) return "Head";
                if (Math.abs(x - 0.5) > 0.2 && y < 0.69)
                  return side + (y < 0.44 ? "Shoulder" : "Elbow");
                if (y > 0.59) return side + (y < 0.77 ? "Hip" : "Knee");
                return "Fixed";
              });
              const pivots = {};
              for (const joint of new Set(joints)) {
                if (joint === "Fixed") continue;
                const points = [];
                paths.forEach((q, i) => {
                  if (joints[i] === joint)
                    for (let n = 0; n <= 24; n++)
                      points.push(q.node.getPointAtLength((q.len * n) / 24));
                });
                const ys = points.map((pt) => pt.y);
                const y = joint === "Head" ? Math.max(...ys) : Math.min(...ys);
                const band = points.filter(
                  (pt) => Math.abs(pt.y - y) <= h * 0.035,
                );
                pivots[joint] = [
                  band.reduce((a, pt) => a + pt.x, 0) / band.length,
                  y,
                ];
              }
              set({
                ...cfg,
                name: file.name.replace(/\.svg$/i, ""),
                sync: false,
                action: "Standing",
                cutout: {
                  w,
                  h,
                  parts: paths.map(
                    ({ d, fill, stroke, width, rule, opacity }, i) => ({
                      d,
                      fill,
                      stroke,
                      width,
                      rule,
                      opacity,
                      joint: joints[i],
                    }),
                  ),
                  pivots,
                },
              });
              A(0);
            } catch (err) {
              window.dispatchEvent(
                new CustomEvent("inktrail-notice", {
                  detail: err?.message || String(err),
                }),
              );
            }
          }}
        />
      </label>
      {model && (
        <>
          <p>
            Choose a joint, click each matching path, then set the joint pivot.
            Elbows follow shoulders and knees follow hips. Use Skeleton angle
            sliders to animate. Face and clothing controls apply to the built-in
            cast.
          </p>
          <select
            aria-label="Cutout joint"
            value={joint}
            onChange={(e) => {
              J(e.target.value);
              P(false);
            }}
          >
            {bones.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          {model.parts.some(q=>q.layer==="foreground_props_and_effects")&&
            <label>Attach foreground props
              <select aria-label="Attach foreground props" value={model.parts.find(q=>q.layer==="foreground_props_and_effects").joint}
                onChange={e=>update({parts:model.parts.map(q=>q.layer==="foreground_props_and_effects"?{...q,joint:e.target.value}:q)})}>
                <option value="Fixed">Fixed</option><option value="LeftElbow">Left forearm</option><option value="RightElbow">Right forearm</option>
              </select>
            </label>}
          <button
            className={pivot ? "active" : ""}
            disabled={joint === "Fixed"}
            onClick={() => P(!pivot)}
          >
            {pivot ? "Click to place pivot" : "Set joint pivot"}
          </button>
          <svg
            className="pad"
            viewBox={"0 0 " + model.w + " " + model.h}
            onClick={(e) => {
              if (!pivot) return;
              const ctm = e.currentTarget.getScreenCTM();
              if (!ctm) return;
              const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(
                ctm.inverse(),
              );
              update({ pivots: { ...model.pivots, [joint]: [pt.x, pt.y] } });
              P(false);
            }}
          >
            {model.parts.map((q, i) => (
              <path
                key={i}
                d={q.d}
                fill={q.fill}
                stroke={q.joint === joint ? "#f06b42" : q.stroke}
                strokeWidth={
                  q.joint === joint ? Math.max(model.w / 120, q.width) : q.width
                }
                onClick={() => {
                  if (pivot || q.chain) return;
                  A(i);
                  update({
                    parts: model.parts.map((p, k) =>
                      k === i ? { ...p, joint } : p,
                    ),
                  });
                }}
              />
            ))}
            {model.pivots[joint] && (
              <circle
                cx={model.pivots[joint][0]}
                cy={model.pivots[joint][1]}
                r={model.w * 0.02}
                fill="#14a38e"
                stroke="#fff"
              />
            )}
          </svg>
          <small>
            Path {active + 1} · {model.parts[active]?.joint}
          </small>
          <button onClick={() => set({ ...cfg, cutout: null })}>
            Return to built-in cast
          </button>
        </>
      )}
    </details>
  );
}
