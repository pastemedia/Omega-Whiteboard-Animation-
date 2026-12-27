import React from "react";
import {
  Copy,
  Trash2,
  FlipHorizontal,
  FlipVertical,
  RotateCcw,
  Diamond,
  Scissors,
  Camera,
  Eye,
  Maximize,
} from "lucide-react";
import { Nodes } from "./professional";
import { LetterPad } from "./workbench";
import { CameraTrack, Directions, PenKeys } from "./direction";
import { HandPanel } from "./hand-panel";
import { travel } from "./trace";
import { handwriting } from "./lettering";
import { pose } from "./motion";
import { clamp, uid, home, ink, split } from "./engine";
import { B, N, Select, Curve, notify } from "./studio-ui";

export const InspectorPanel = React.memo(function InspectorPanel({
  prefs,
  savePrefs,
  floatPos,
  FloatPos,
  floatDrag,
  tab,
  A,
  o,
  p,
  selected,
  items,
  index,
  plan,
  cam,
  cursor,
  total,
  fonts,
  working,
  Working,
  nodes,
  NodesOpen,
  fraction,
  Fraction,
  keyPos,
  KeyPos,
  clipcam,
  ClipCam,
  current,
  duplicate,
  remove,
  applySelection,
  Multi,
  Paths,
  M,
  patch,
  change,
  textData,
  num,
  align,
  cameraNumber,
  fit,
  edit,
  V,
  keyframe,
  choose,
}) {
  return (
    <aside
      className={"right" + (prefs.floatInspector ? " floating" : "")}
      style={
        prefs.floatInspector && floatPos
          ? {
              left: clamp(floatPos[0], 0, Math.max(0, innerWidth - 260)),
              top: clamp(floatPos[1], 0, Math.max(0, innerHeight - 160)),
              right: "auto",
            }
          : {}
      }
    >
      {prefs.floatInspector && (
        <div
          className="floatGrip"
          onPointerDown={(e) => {
            if (e.target.closest("button")) return;
            const b = e.currentTarget.parentElement.getBoundingClientRect();
            floatDrag.current = [e.clientX - b.x, e.clientY - b.y];
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              FloatPos([
                clamp(
                  e.clientX - floatDrag.current[0],
                  0,
                  Math.max(0, innerWidth - 260),
                ),
                clamp(
                  e.clientY - floatDrag.current[1],
                  0,
                  Math.max(0, innerHeight - 160),
                ),
              ]);
          }}
        >
          Inspector{" "}
          <button onClick={() => savePrefs({ floatInspector: false })}>
            Dock
          </button>
        </div>
      )}

      <div className="row tabs">
        {["Object", "Camera", "Hand"].map((t) => (
          <B key={t} active={tab === t} onClick={() => A(t)}>
            {t}
          </B>
        ))}
      </div>
      <div className="scroll">
        {tab === "Object" &&
          (o ? (
            <>
              <h2>
                <span>{o.name}</span>
                <B title="Duplicate" icon={Copy} onClick={duplicate} />
                <B icon={Trash2} title="Delete" onClick={remove} />
              </h2>
              {selected.length > 1 && (
                <div className="multiNotice" role="status">
                  <span>
                    {selected.length} selected · inspector edits {o.name}
                  </span>
                  <div className="row">
                    <button onClick={() => applySelection({ group: uid() })}>
                      Group
                    </button>
                    <button
                      disabled={!o.group}
                      onClick={() => {
                        applySelection({ group: null });
                        Multi([]);
                      }}
                    >
                      Ungroup
                    </button>
                  </div>
                </div>
              )}
              {(o.svg || o.image) && !o.actor && (
                <B cls="active" onClick={() => Paths(true)}>
                  Edit drawing paths
                </B>
              )}
              {o.actor && (
                <button onClick={() => M("Cast")}>Edit character</button>
              )}
              {typeof o.text === "string" && (
                <>
                  <textarea
                    dir="auto"
                    value={o.text}
                    onChange={(e) =>
                      patch(
                        textData(e.target.value, o.font, o.h),
                        true,
                        "item-text:" + o.id,
                      )
                    }
                  />
                  {!o.svg && (
                    <Select
                      label="Text reveal"
                      value={o.lineReveal || "Whole block"}
                      list={[
                        "Whole block",
                        "Auto per line",
                        "Left to right",
                        "Right to left",
                      ]}
                      set={(v) =>
                        patch({ lineReveal: v === "Whole block" ? "" : v })
                      }
                    />
                  )}
                  <Select
                    label="Typeface"
                    value={o.font}
                    list={[...new Set([o.font, ...fonts])]}
                    set={(f) => patch(textData(o.text, f, o.h))}
                  />
                  <B
                    disabled={!!working || !o.text.trim()}
                    onClick={async () => {
                      Working("ink");
                      try {
                        const data = await handwriting(o.text, o.font);
                        if (
                          current.current === p &&
                          document.querySelector(".right textarea")?.value ===
                            o.text
                        )
                          patch({
                            svg: data.svg,
                            customInk: true,
                            w: o.h * data.ratio,
                            effect: "Draw",
                          });
                      } finally {
                        Working("");
                      }
                    }}
                  >
                    {working === "ink" ? "Tracing…" : "Trace handwriting"}
                  </B>
                  <LetterPad {...{ o, prefs, savePrefs, patch }} />
                  <small>
                    Choose a matching Noto font first. Stroke order is
                    estimated. Trace again after edits.
                  </small>
                </>
              )}
              {o.svg && !o.actor && (
                <details>
                  <summary>Stroke studio</summary>
                  <label>
                    Drawing preset
                    <select
                      value=""
                      onChange={(e) => {
                        const [
                          medium,
                          pressure,
                          wobble,
                          natural,
                          corner,
                          wash,
                          outlineFirst,
                          dynamics,
                        ] = [
                          ["Ink", 25, 2, true, true, false, false, true],
                          ["Pencil", 38, 9, true, true, true, false, true],
                          [
                            "Clean",
                            0,
                            0,
                            false,
                            false,
                            false,
                            false,
                            false,
                          ],
                          [
                            "Brush pen",
                            17,
                            3,
                            true,
                            true,
                            true,
                            true,
                            true,
                          ],
                          ["Chalk", 8, 7, true, false, true, false, false],
                        ][Number(e.target.value)];
                        patch({
                          medium,
                          pressure,
                          wobble,
                          natural,
                          corner,
                          wash,
                          outlineFirst,
                          dynamics,
                          lift: true,
                        });
                      }}
                    >
                      <option value="" disabled>
                        Choose stroke settings
                      </option>
                      {[
                        "Natural pen",
                        "Pencil sketch",
                        "Technical line",
                        "Outline then paint",
                        "Chalkboard",
                      ].map((x, i) => (
                        <option key={x} value={i}>
                          {x}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Select
                    label="Medium"
                    value={o.medium || "Clean"}
                    list={[
                      "Clean",
                      "Ink",
                      "Pencil",
                      "Fineliner",
                      "Highlighter",
                      "Calligraphy",
                      "Charcoal",
                      "Crayon",
                      "Pastel",
                      "Ballpoint",
                      "Mechanical",
                      "Brush pen",
                      "Dry brush",
                      "Roller",
                      "Airbrush",
                      "Crosshatch",
                      "Watercolour",
                      "Chalk",
                    ]}
                    set={(medium) => patch({ medium })}
                  />
                  <N
                    label="Pressure %"
                    min={0}
                    max={100}
                    value={o.pressure || 0}
                    set={(pressure) => patch({ pressure })}
                  />
                  <N
                    label="Wobble %"
                    min={0}
                    max={100}
                    value={o.wobble || 0}
                    set={(wobble) => patch({ wobble })}
                  />
                  <label>
                    <input
                      type="checkbox"
                      checked={!!o.natural}
                      onChange={(e) => patch({ natural: e.target.checked })}
                    />
                    Natural acceleration
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={!!o.wash}
                      onChange={(e) => patch({ wash: e.target.checked })}
                    />
                    Progressive colour
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={!!o.corner}
                      onChange={(e) => patch({ corner: e.target.checked })}
                    />
                    Slow at corners
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={!!o.dynamics}
                      onChange={(e) =>
                        patch({
                          dynamics: e.target.checked,
                          corner: true,
                          natural: true,
                        })
                      }
                    />
                    Velocity and pressure response
                  </label>
                  {!o.actor && (
                    <details onToggle={(e) => NodesOpen(e.currentTarget.open)}>
                      <summary>Vector nodes</summary>
                      {nodes && <Nodes key={o.id} {...{ o, patch }} />}
                    </details>
                  )}
                  <B onClick={() => patch({ svg: travel(o.svg) })}>
                    Optimize open strokes
                  </B>
                </details>
              )}
              <h3>Transform</h3>
              <div className="row align">
                {["Left", "Center", "Right", "Top", "Middle", "Bottom"].map(
                  (v, i) => (
                    <B
                      key={v}
                      title={"Align " + v}
                      onClick={() => align(i < 3 ? "x" : "y", (i % 3) - 1)}
                    >
                      {["⇤", "↔", "⇥", "⤒", "↕", "⤓"][i]}
                    </B>
                  ),
                )}
              </div>
              <div className="fields">
                {num("x", "X")}
                {num("y", "Y")}
                {num("w", "Width", 1)}
                {num("h", "Height", 1)}
                {num("angle", "Rotation °")}
                <div className="row">
                  <B
                    icon={FlipHorizontal}
                    title="Flip horizontally"
                    active={o.flip}
                    onClick={() => patch({ flip: !o.flip })}
                  />
                  <B
                    icon={FlipVertical}
                    title="Flip vertically"
                    active={o.flipY}
                    onClick={() => patch({ flipY: !o.flipY })}
                  />
                </div>
              </div>
              {!o.image && (
                <>
                  <h3>Appearance</h3>
                  <div className="row">
                    <label>
                      Stroke
                      <input
                        type="color"
                        value={o.color || ink}
                        onChange={(e) => patch({ color: e.target.value })}
                      />
                    </label>
                    <label>
                      Fill
                      <input
                        type="color"
                        value={o.fill || "#ffffff"}
                        onChange={(e) => patch({ fill: e.target.value })}
                      />
                    </label>
                    {num("weight", "Weight", 0.1, 15, 0.1)}
                    <B
                      title="Original colours"
                      icon={RotateCcw}
                      onClick={() =>
                        patch({ color: "", fill: "", weight: 1 })
                      }
                    />
                  </div>
                </>
              )}
              <h3>Track and timing</h3>
              <div className="fields">
                <N
                  label="Visual track"
                  min={1}
                  max={128}
                  value={(o.lane || 0) + 1}
                  set={(v) => patch({ lane: Math.round(v) - 1 })}
                />
                <N
                  label="Start (s)"
                  min={0}
                  max={86400}
                  value={plan[index].start}
                  step={0.1}
                  set={(at) => patch({ at })}
                />
              </div>
              <label>
                <input
                  type="checkbox"
                  checked={o.at == null}
                  onChange={() =>
                    patch({ at: o.at == null ? plan[index].start : null })
                  }
                />{" "}
                Follow previous clip
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={!!o.hideAfter}
                  onChange={() => patch({ hideAfter: !o.hideAfter })}
                />{" "}
                Hide at clip end
              </label>
              <div className="fields">
                <N
                  label="Opacity %"
                  min={0}
                  max={100}
                  value={o.opacity ?? 100}
                  set={(opacity) => patch({ opacity })}
                />
                <N
                  label="Exit fade (s)"
                  min={0}
                  step={0.1}
                  value={o.fadeOut || 0}
                  set={(fadeOut) => patch({ fadeOut, hideAfter: true })}
                />
              </div>
              <h3>Object motion</h3>
              <select
                value=""
                aria-label="Apply motion preset"
                onChange={(e) => {
                  const kind = e.target.value,
                    base = pose(o);
                  const frame = (
                    f,
                    ratio,
                    angle = 0,
                    dy = 0,
                    alpha = base.opacity,
                  ) => ({
                    f,
                    pose: {
                      ...base,
                      w: base.w * ratio,
                      h: base.h * ratio,
                      angle: base.angle + angle,
                      y: base.y + dy,
                      opacity: alpha,
                    },
                  });
                  const ready = {
                    Float: [
                      frame(0, 1),
                      frame(0.5, 1, 0, -o.h * 0.25),
                      frame(1, 1),
                    ],
                    "Spin in": [frame(0, 0.15, -180, 0, 0), frame(1, 1)],
                    Nod: [
                      frame(0, 1),
                      frame(0.4, 1, 12),
                      frame(0.7, 1, -7),
                      frame(1, 1),
                    ],
                    "Walk across": [
                      frame(0, 1),
                      { f: 1, pose: { ...base, x: base.x + o.w * 1.8 } },
                    ],
                    "Bounce in": [
                      frame(0, 0.5, 0, -o.h, 0),
                      frame(0.65, 1.12, 0, o.h * 0.09),
                      frame(0.85, 0.96, 0, -o.h * 0.04),
                      frame(1, 1),
                    ],
                    Pulse: [frame(0, 1), frame(0.5, 1.22), frame(1, 1)],
                    Swing: [
                      frame(0, 1, -20),
                      frame(0.35, 1, 13),
                      frame(0.68, 1, -6),
                      frame(1, 1),
                    ],
                    "Rise and fade": [
                      frame(0, 1, 0, o.h * 0.7, 0),
                      frame(1, 1),
                    ],
                  }[kind];
                  if (ready)
                    patch({
                      effect: "Instant",
                      origin: ready[0].pose,
                      motion: ready.slice(1),
                    });
                }}
              >
                <option disabled value="">
                  Apply motion preset…
                </option>
                {[
                  "Bounce in",
                  "Pulse",
                  "Swing",
                  "Rise and fade",
                  "Float",
                  "Spin in",
                  "Nod",
                  "Walk across",
                ].map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>

              <p>
                Save the starting pose, then move or resize and save another
                pose at a later percentage.
              </p>
              <N
                label="Pose position (%)"
                min={0}
                max={100}
                value={fraction}
                set={Fraction}
              />
              <div className="row">
                <B
                  icon={Diamond}
                  onClick={() => {
                    if (fraction === 0) {
                      patch({ origin: pose(o) });
                      return;
                    }
                    let f = fraction / 100;
                    patch({
                      motion: [
                        ...(o.motion || []).filter((k) => k.f !== f),
                        { f, pose: pose(o) },
                      ].sort((a, b) => a.f - b.f),
                    });
                  }}
                >
                  Save pose
                </B>
                <B onClick={() => patch({ motion: [], origin: null })}>
                  Clear
                </B>
              </div>
              {[
                ...(o.origin ? [{ f: 0, pose: o.origin }] : []),
                ...(o.motion || []),
              ].map((k) => (
                <div key={k.f} className="row">
                  <B
                    onClick={() => {
                      Fraction(k.f * 100);
                      patch(k.pose);
                    }}
                  >
                    Recall {Math.round(k.f * 100)}%
                  </B>
                  <B
                    icon={Trash2}
                    title="Remove pose"
                    onClick={() =>
                      patch(
                        k.f
                          ? { motion: o.motion.filter((v) => v !== k) }
                          : { origin: null },
                      )
                    }
                  />
                </div>
              ))}
              <h3>Animation</h3>
              {o.svg && (
                <>
                  <label>
                    <input
                      type="checkbox"
                      checked={!!o.outlineFirst}
                      onChange={() =>
                        patch({ outlineFirst: !o.outlineFirst })
                      }
                    />{" "}
                    Outlines before color
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={o.lift !== false}
                      onChange={() => patch({ lift: o.lift === false })}
                    />{" "}
                    Lift pen between strokes
                  </label>
                </>
              )}
              <Select
                value={o.effect}
                list={[
                  "Draw",
                  "Fade",
                  "Move",
                  "Scale",
                  "Rotate",
                  "Wipe",
                  "Erase",
                  "Reverse draw",
                  "Instant",
                ]}
                set={(effect) => patch({ effect })}
              />
              <div className="fields">
                {num("duration", "Draw (s)", 0.1, 600, 0.1)}
                {num("pause", "Pause (s)", 0, 600, 0.1)}
                {num("transition", "Transition (s)", 0, 600, 0.1)}
                <Select
                  label="Easing"
                  list={["Smooth", "Linear", "Ease in", "Ease out", "Bézier"]}
                  value={o.easing}
                  set={(easing) => patch({ easing })}
                />
              </div>
              {o.svg && (
                <>
                  <label>
                    <input
                      type="checkbox"
                      checked={o.reverse}
                      onChange={() => patch({ reverse: !o.reverse })}
                    />{" "}
                    Reverse path order
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={o.backwards}
                      onChange={() => patch({ backwards: !o.backwards })}
                    />{" "}
                    Reverse direction
                  </label>
                  <B
                    icon={Scissors}
                    onClick={() => {
                      let parts = split(o);
                      if (parts.length < 2) return notify("Only one path");
                      change({
                        items: [
                          ...items.slice(0, index),
                          ...parts,
                          ...items.slice(index + 1),
                        ],
                      });
                      choose(parts[0]);
                    }}
                  >
                    Separate paths
                  </B>
                </>
              )}
            </>
          ) : (
            <p>Select a drawing or add one from the library.</p>
          ))}
        {tab === "Camera" && (
          <>
            <CameraTrack
              {...{ p, change, cam, cursor, total }}
              recall={(v) => {
                edit();
                V(v);
              }}
            />
            <label>
              <input
                type="checkbox"
                checked={!!prefs.safeZones}
                onChange={(e) => savePrefs({ safeZones: e.target.checked })}
              />{" "}
              Show safe zones
            </label>
            <Directions
              {...{ p, change, o, patch, cam }}
              recall={(v) => {
                edit();
                V(v);
              }}
            />
            <label>
              <input
                type="checkbox"
                checked={!!prefs.flight}
                onChange={(e) => savePrefs({ flight: e.target.checked })}
              />{" "}
              Show camera path
            </label>
            {prefs.flight && (
              <small>
                Drag numbered timed views on the canvas or focus one and use
                arrow keys. Shift moves farther. Use the map for overlapping
                keys.
              </small>
            )}
            <h2>Camera view</h2>
            <div className="row">
              <button
                onClick={() =>
                  ClipCam({
                    cam: { ...cam },
                    keys: o?.keys || [],
                    bend: o?.bend || 0,
                  })
                }
              >
                Copy view
              </button>
              <button
                disabled={!clipcam}
                onClick={() => {
                  V(clipcam.cam);
                  if (o && !o.lane) patch(clipcam);
                  else edit();
                }}
              >
                Paste view
              </button>
            </div>
            {o && !!o.lane && (
              <p>
                Track 1 controls the camera. Choose a base clip to change the
                camera path.
              </p>
            )}
            {o && !o.lane && (
              <>
                <N
                  label="Path bend %"
                  value={o.bend || 0}
                  min={-200}
                  max={200}
                  set={(bend) => patch({ bend })}
                />
                <Select
                  label="Motion easing"
                  value={o.easing}
                  list={["Smooth", "Linear", "Ease in", "Ease out", "Bézier"]}
                  set={(easing) => patch({ easing })}
                />
                <Curve o={o} patch={patch} />
              </>
            )}

            <div className="fields">
              {cameraNumber("x", "Position X")}
              {cameraNumber("y", "Position Y")}
              {cameraNumber("zoom", "Zoom %", 1, 3000)}
              {cameraNumber("roll", "Roll °")}
              {cameraNumber("pitch", "Pitch °", -65, 65)}
              {cameraNumber("yaw", "Yaw °", -65, 65)}
            </div>
            <div className="row">
              <B icon={Maximize} onClick={() => fit(o ? [o] : items)}>
                Fit
              </B>
              <B
                icon={RotateCcw}
                onClick={() => {
                  edit();
                  V(home);
                }}
              >
                Reset
              </B>
            </div>
            {o && !o.lane && (
              <>
                <h3>{o.name}</h3>
                <B
                  cls="wide primary"
                  icon={Camera}
                  onClick={() => {
                    V(cam);
                    patch({ cam: { ...cam } });
                  }}
                >
                  Set camera
                </B>
                <B
                  icon={Eye}
                  onClick={() => {
                    edit();
                    V(o.cam);
                  }}
                >
                  Recall saved view
                </B>
                <h3>Movement during drawing</h3>
                <N
                  label="Keyframe position (%)"
                  min={0.1}
                  max={100}
                  value={keyPos}
                  set={KeyPos}
                />
                <B icon={Diamond} onClick={keyframe}>
                  Save keyframe
                </B>
                {o.keys.map((k) => (
                  <div className="row" key={k.f}>
                    <B
                      icon={Diamond}
                      onClick={() => {
                        edit();
                        KeyPos(k.f * 100);
                        V(k.cam);
                      }}
                    >
                      {Math.round(k.f * 100)}%
                    </B>
                    <B
                      icon={Trash2}
                      onClick={() =>
                        patch({ keys: o.keys.filter((a) => a !== k) })
                      }
                    />
                  </div>
                ))}
              </>
            )}
          </>
        )}
        {tab === "Hand" && (
          <>
            {o && (
              <details open={!!o.penStyle || !!o.hideHand}>
                <summary>Hand for this drawing</summary>
                <label>
                  <input
                    type="checkbox"
                    disabled={o.locked}
                    checked={!!o.hideHand}
                    onChange={(e) => patch({ hideHand: e.target.checked })}
                  />{" "}
                  Hide hand on this drawing
                </label>
                <p>
                  {o.penStyle
                    ? o.penStyle.profile + " · " + o.penStyle.hand
                    : "Using the board hand"}
                </p>
                <button
                  disabled={o.locked}
                  onClick={() => {
                    const style = Object.fromEntries(
                      "hand stitch gripBuild contact profile handSize skin sleeve nails accessory side hold gripAngle arrival wristMode bareWrist liftHeight nibX nibY flex autoSide"
                        .split(" ")
                        .map((k) => [k, p[k] ?? null]),
                    );
                    if (p.profile === "Custom") style.customHand = p.customHand;
                    patch({ penStyle: style });
                  }}
                >
                  Pin current hand
                </button>
                <button
                  disabled={o.locked || !o.penStyle}
                  onClick={() => patch({ penStyle: undefined })}
                >
                  Use board hand
                </button>
                <small>
                  Pin a style, then change the board hand for other clips.
                  Hidden on the board hides all hands.
                </small>
              </details>
            )}
            {o && <PenKeys {...{ o, patch }} />}
            <HandPanel {...{ p, change, prefs, savePrefs }} />
          </>
        )}
      </div>
    </aside>
  );
});
