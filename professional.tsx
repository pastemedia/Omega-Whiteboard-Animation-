import { linkedTrim } from "./timeline";
import React, { useState, useRef, useEffect, useMemo } from "react";
import { uid, parse, clamp } from "./engine";
import svgpath from "svgpath";
import { pose } from "./motion";
import { buffers } from "./audio";

import { queue, enqueue, prioritize, discard, count } from "./checkpoints";
export function Queue({ p, pack, batch, disabled }) {
  const [list, set] = useState([]),
    [busy, B] = useState(false);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  const refresh = async () => {
    const rows = await Promise.all(
      (await queue()).map(async (job) => ({
        ...job,
        frames: await count(job.id),
      })),
    );
    if (alive.current) set(rows);
  };
  useEffect(() => {
    refresh().catch(() => {});
  }, []);
  async function run(parallel) {
    B(true);
    try {
      const entries = await queue();
      await batch(
        entries.map((j) => ({
          ...j,
          arrayBuffer: () =>
            j.bytes instanceof Blob ? j.bytes.arrayBuffer() : j.bytes,
        })),
        async (job) => {
          await discard(job.id);
          await refresh();
        },
        parallel,
      );
    } finally {
      if (alive.current) B(false);
    }
  }
  return (
    <details>
      <summary>Render queue · {list.length}</summary>
      <p>
        Local snapshots · full MP4. Interrupted jobs reuse verified PNG frames.
        Encoding restarts. Cached frames can use substantial disk space. Remove
        snapshots to free space.
      </p>
      <button
        disabled={disabled || busy}
        onClick={async () => {
          B(true);
          try {
            await enqueue(p.name, pack(p));
            await refresh();
          } catch (e) {
            window.dispatchEvent(
              new CustomEvent("inktrail-notice", {
                detail: e?.message || String(e),
              }),
            );
          } finally {
            if (alive.current) B(false);
          }
        }}
      >
        Queue current board
      </button>
      {list.map((j) => (
        <div className="jobRow" key={j.id}>
          <span>
            {j.name} · {j.frames} cached frames
          </span>
          <button
            disabled={busy || list[0] === j}
            onClick={async () => {
              const { frames, ...job } = j;
              await prioritize(job);
              await refresh();
            }}
          >
            Move first
          </button>
          <button
            disabled={busy}
            onClick={async () => {
              await discard(j.id);
              await refresh();
            }}
          >
            Remove job
          </button>
        </div>
      ))}
      <button disabled={!list.length || busy} onClick={() => run(true)}>
        Render queue in background
      </button>
      <button disabled={!list.length || busy} onClick={() => run(false)}>
        Render queued boards
      </button>
    </details>
  );
}

export function Nodes({ o, patch }) {
  const { paths, w, h } = useMemo(() => parse(o.svg), [o.svg]);
  const [index, I] = useState(0),
    [draft, D] = useState(null);
  useEffect(() => {
    D(null);
  }, [o.svg]);
  const i = Math.min(index, Math.max(0, paths.length - 1)),
    p = paths[i];
  const baseSegs = useMemo(
    () =>
      p
        ? svgpath(p.d)
            .abs()
            .unshort()
            .iterate((s, _idx, x, y) =>
              s[0] === "H"
                ? [["L", s[1], y]]
                : s[0] === "V"
                  ? [["L", x, s[1]]]
                  : undefined,
            ).segments
        : [],
    [p?.d],
  );
  const bgPath = useMemo(() => paths.map((q) => q.d).join(" "), [paths]);
  if (!paths.length) return <p>No editable vector paths in this drawing.</p>;
  const segs = draft || baseSegs;
  const d = segs.map(([k, ...values]) => k + values.join(" ")).join(" ");
  const pts = [];
  segs.forEach((seg, n) => {
    if (["C", "Q", "M", "L"].includes(seg[0]))
      for (let j = 1; j < seg.length; j += 2)
        pts.push({ n, j, x: seg[j], y: seg[j + 1] });
  });
  function apply(remove = false, speedOverride = null, groupKey = "") {
    const doc = document.implementation.createDocument(
      "http://www.w3.org/2000/svg",
      "svg",
    );
    doc.documentElement.setAttribute("viewBox", "0 0 " + w + " " + h);
    paths.forEach((q, j) => {
      if (remove && i === j) return;
      const el = doc.createElementNS(doc.documentElement.namespaceURI, "path");
      for (const [k, v] of Object.entries({
        d: i === j ? d : q.d,
        fill: q.fill,
        stroke: q.stroke,
        "stroke-width": q.width,
        opacity: q.opacity,
        "fill-rule": q.rule,
        "data-speed": i === j && speedOverride != null ? speedOverride : q.speed,
        "data-fixed": q.fixed ? "1" : "0",
        "data-reverse": q.backwards ? "1" : "0",
      }))
        el.setAttribute(k, v);
      doc.documentElement.append(el);
    });
    const svg = new XMLSerializer().serializeToString(doc);
    parse(svg);
    patch({ svg }, true, groupKey);
    D(null);
  }
  return (
    <div>
      <label>
        Path number
        <input
          type="number"
          min="1"
          max={paths.length}
          value={i + 1}
          onChange={(e) => {
            I(clamp(Math.round(+e.target.value) - 1, 0, paths.length - 1));
            D(null);
          }}
        />
      </label>
      {draft && (
        <small role="status">
          Unsaved node edits — click Apply nodes before switching paths.
        </small>
      )}
      <label>
        Stroke speed ×
        <input
          type="range"
          min=".1"
          max="4"
          step=".1"
          value={p.speed}
          onChange={(e) =>
            apply(false, +e.target.value, "node-speed:" + o.id + ":" + i)
          }
        />
        {p.speed.toFixed(1)}
      </label>
      <svg
        className="pad"
        viewBox={[-w * 0.05, -h * 0.05, 1.1 * w, 1.1 * h].join(" ")}
      >
        <path
          d={bgPath}
          stroke="#bbc5ce"
          fill="none"
          strokeWidth={w / 200}
        />
        <path d={d} fill="none" stroke="#206577" strokeWidth={w / 180} />
        {pts.slice(0, 600).map(({ n, j, x, y }) => (
          <circle
            key={n + "-" + j}
            cx={x}
            cy={y}
            r={w / 60}
            fill={j === segs[n].length - 2 ? "#117f70" : "#ed8154"}
            onPointerDown={(e) =>
              e.currentTarget.setPointerCapture(e.pointerId)
            }
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const ctm = e.currentTarget.ownerSVGElement?.getScreenCTM();
              if (!ctm) return;
              const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(
                ctm.inverse(),
              );
              const a = segs.slice();
              const seg = a[n].slice();
              seg[j] = +pt.x.toFixed(2);
              seg[j + 1] = +pt.y.toFixed(2);
              a[n] = seg;
              D(a);
            }}
          />
        ))}
      </svg>
      {pts.length > 600 && (
        <small role="status">
          Showing first 600 of {pts.length} editable nodes.
        </small>
      )}
      <button onClick={() => apply()}>Apply nodes</button>
      <button disabled={paths.length < 2} onClick={() => apply(true)}>
        Delete path
      </button>
    </div>
  );
}

export function Mixer({ t, update }) {
  const b = buffers.get(t.src);
  const levels = useMemo(() => {
    if (!b) return null;
    let power = 0,
      n = 0,
      peak = 0,
      first = Infinity,
      last = 0;
    for (let k = 0; k < b.numberOfChannels; k++) {
      const d = b.getChannelData(k);
      for (
        let i = Math.floor(t.trim * b.sampleRate);
        i < Math.min(d.length, (t.trim + t.length) * b.sampleRate);
        i++
      ) {
        const v = Math.abs(d[i]);
        peak = Math.max(peak, v);
        power += v * v;
        n++;
        if (v > 0.018) {
          first = Math.min(first, i / b.sampleRate);
          last = Math.max(last, i / b.sampleRate);
        }
      }
    }
    return { peak, rms: Math.sqrt(power / Math.max(1, n)), first, last };
  }, [b, t.trim, t.length]);
  if (!levels) return null;
  const db = (v) => (20 * Math.log10(Math.max(0.00001, v))).toFixed(1);
  return (
    <details>
      <summary>Mastering · source levels</summary>
      <p>
        Peak {db(levels.peak)} dBFS · RMS {db(levels.rms)} dBFS
      </p>
      <button
        disabled={!levels.rms}
        onClick={() =>
          update({
            volume: Math.min(2, 0.126 / levels.rms, 0.94 / levels.peak),
            gate: false,
          })
        }
      >
        Target −18 dB RMS
      </button>
      <button
        disabled={levels.last - levels.first < 0.1}
        onClick={() => {
          const trim = Math.max(t.trim, levels.first - 0.08);
          update({
            trim,
            start: t.start + trim - t.trim,
            length: Math.min(t.trim + t.length, levels.last + 0.12) - trim,
          });
        }}
      >
        Trim quiet edges
      </button>
      <label>
        <input
          type="checkbox"
          checked={!!t.limit}
          onChange={(e) => update({ limit: e.target.checked })}
        />
        Peak limiter
      </label>
      {Object.entries({
        bass: ["Bass dB", -12, 12, 1, 0],
        midHz: ["Mid frequency Hz", 200, 8000, 50, 2300],
        bandQ: ["Mid Q", 0.2, 5, 0.1, 1],
        midGain: ["Mid gain dB", -12, 12, 1, 0],
        treble: ["Treble dB", -12, 12, 1, 0],
        fadeIn: ["Fade in", 0, t.length / 2, 0.01, t.fade],
        fadeOut: ["Fade out", 0, t.length / 2, 0.01, t.fade],
      }).map(([k, [name, min, max, step, fallback]]) => (
        <label key={k}>
          {name} · {t[k] ?? fallback}
          <input
            type="range"
            aria-label={name}
            min={min}
            max={max}
            step={step}
            value={t[k] ?? fallback}
            onChange={(e) =>
              update({ [k]: +e.target.value }, "mixer:" + t.id + ":" + k)
            }
          />
        </label>
      ))}
      <button onClick={() => update({ fadeIn: undefined, fadeOut: undefined })}>
        Link fades
      </button>
      <label>
        Compression ratio
        <input
          type="range"
          min="1"
          max="12"
          value={t.ratio || 1}
          onChange={(e) =>
            update({ ratio: +e.target.value }, "mixer:" + t.id + ":ratio")
          }
        />
        {t.ratio || 1} ∶ 1
      </label>
    </details>
  );
}

export function createsParentCycle(items, childId, candidateParentId) {
  if (!candidateParentId) return false;
  if (candidateParentId === childId) return true;
  const byId = new Map(items.map((it) => [it.id, it]));
  const seen = new Set([childId]);
  let cur = candidateParentId;
  while (cur) {
    if (seen.has(cur)) return true;
    seen.add(cur);
    cur = byId.get(cur)?.parent || "";
  }
  return false;
}

export function Desk({
  o,
  p,
  index,
  plan,
  cursor,
  change,
  patch,
  seek,
  close,
  view,
  V,
  stage,
  playing,
}) {
  const [xy, move] = useState([40, 85]),
    drag = useRef(null),
    mirror = useRef(null);
  const [name, N] = useState("");
  useEffect(() => {
    const onResize = () =>
      move(([x, y]) => [
        clamp(x, 0, Math.max(0, innerWidth - 310)),
        clamp(y, 0, Math.max(0, innerHeight - 120)),
      ]);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const items = p.items,
    s = plan[index],
    markers = p.markers || [];
  const cut = s ? cursor - s.draw : 0,
    inside = o && cut >= 0.1 && o.duration - cut >= 0.1;
  const extent = items.reduce(
    (m, v) => Math.max(m, Math.abs(v.x) + v.w, Math.abs(v.y) + v.h),
    600,
  );
  useEffect(() => {
    const c = mirror.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    const blit = () => {
      const src = stage.current?.canvas;
      if (src && src.width > 0 && src.height > 0 && c.width > 0 && c.height > 0)
        ctx.drawImage(src, 0, 0, c.width, c.height);
    };
    if (!playing) {
      blit();
      return;
    }
    let id;
    function copy() {
      blit();
      id = requestAnimationFrame(copy);
    }
    copy();
    return () => cancelAnimationFrame(id);
  }, [playing, p, view, cursor, stage]);
  function ripple(duration) {
    if (!s) return;
    const delta = duration - o.duration;
    change({
      items: items.map((v, i) =>
        v === o
          ? { ...v, duration }
          : v.at != null && plan[i].lane === s.lane && v.at >= s.end
            ? { ...v, at: v.at + delta }
            : v,
      ),
    });
  }
  function split() {
    const a = o.inPoint ?? 0,
      b = o.outPoint ?? 1,
      m = a + ((b - a) * cut) / o.duration;
    const pair = [
      {
        ...o,
        duration: cut,
        pause: 0,
        hideAfter: true,
        outPoint: m,
        splitGroup: o.splitGroup || o.id,
      },
      {
        ...o,
        id: uid(),
        splitGroup: o.splitGroup || o.id,
        timeOffset: (o.timeOffset || 0) + cut,
        inPoint: m,
        transition: 0,
        duration: o.duration - cut,
        at: o.at == null ? undefined : cursor,
      },
    ];
    change({
      items: [...items.slice(0, index), ...pair, ...items.slice(index + 1)],
    });
  }
  const next = items[index + 1];
  return (
    <section
      className="proDesk"
      role="region"
      aria-label="Production desk"
      style={{ left: xy[0], top: xy[1] }}
    >
      <div
        className="row"
        onPointerDown={(e) => {
          if (e.target.closest("button")) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = [e.clientX - xy[0], e.clientY - xy[1]];
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            move([
              clamp(e.clientX - drag.current[0], 0, Math.max(0, innerWidth - 310)),
              clamp(e.clientY - drag.current[1], 0, Math.max(0, innerHeight - 120)),
            ]);
        }}
      >
        <strong>Production desk</strong>
        <button onClick={close}>Close desk</button>
      </div>
      <canvas ref={mirror} width="480" height={(480 * p.height) / p.width} />
      <details>
        <summary>Board map</summary>
        <svg
          className="pad"
          viewBox={[-extent, -extent, extent * 2, extent * 2].join(" ")}
          onClick={(e) => {
            const ctm = e.currentTarget.getScreenCTM();
            if (!ctm) return;
            const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(
              ctm.inverse(),
            );
            V({ ...view, x: q.x, y: q.y });
          }}
        >
          {items.map((v) => (
            <rect
              key={v.id}
              x={v.x - v.w / 2}
              y={v.y - v.h / 2}
              width={v.w}
              height={v.h}
              fill={v === o ? "#eb6950" : "#20777d"}
              opacity=".7"
            />
          ))}
          <circle cx={view.x} cy={view.y} r={extent / 30} fill="#111" />
        </svg>
      </details>
      <div className="row">
        <input
          placeholder="Marker name"
          value={name}
          onChange={(e) => N(e.target.value)}
        />
        <button
          onClick={() => {
            change({
              markers: [
                ...markers,
                { id: uid(), name: name || "Cue", at: cursor },
              ].sort((a, b) => a.at - b.at),
            });
            N("");
          }}
        >
          Mark time
        </button>
      </div>
      {markers.map((m) => (
        <div key={m.id} className="row">
          <button onClick={() => seek(m.at)}>
            {m.at.toFixed(2)}s · {m.name}
          </button>
          <button
            onClick={() => change({ markers: markers.filter((a) => a !== m) })}
          >
            Remove cue
          </button>
        </div>
      ))}
      {o && (
        <>
          <strong>{o.name}</strong>
          <label>
            Motion cycles
            <input
              type="number"
              min="1"
              max="100"
              value={o.cycles || 1}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isFinite(n) && n >= 1)
                  patch({ cycles: clamp(Math.round(n), 1, 100) });
              }}
            />
          </label>
          <label>
            Clip mask
            <select
              value={o.mask || "None"}
              onChange={(e) => patch({ mask: e.target.value })}
            >
              {["None", "Oval", "Diamond"].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Follow position
            <select
              value={o.parent || ""}
              onChange={(e) => patch({ parent: e.target.value })}
            >
              <option value="">Independent</option>
              {items
                .filter((x) => !createsParentCycle(items, o.id, x.id))
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
            </select>
          </label>
          {s && !s.lane && (
            <details>
              <summary>Shot controls</summary>
              <label>
                <input
                  type="checkbox"
                  checked={!!o.trackCamera}
                  onChange={(e) => patch({ trackCamera: e.target.checked })}
                />
                Follow motion path
              </label>
              <label>
                Camera shake
                <input
                  type="range"
                  min="0"
                  max="16"
                  value={o.shake || 0}
                  onChange={(e) =>
                    patch(
                      { shake: +e.target.value },
                      true,
                      "desk-shake:" + o.id,
                    )
                  }
                />
              </label>
              {o.keys.map((k, i) => (
                <label key={i}>
                  Camera key {i + 1}
                  <input
                    type="range"
                    value={Math.round(k.f * 100)}
                    min={i ? Math.round(o.keys[i - 1].f * 100) + 1 : 1}
                    max={
                      i === o.keys.length - 1
                        ? 100
                        : Math.round(o.keys[i + 1].f * 100) - 1
                    }
                    onChange={(e) =>
                      patch(
                        {
                          keys: o.keys.map((v, j) =>
                            i === j ? { ...v, f: +e.target.value / 100 } : v,
                          ),
                        },
                        true,
                        "desk-camkey:" + o.id + ":" + i,
                      )
                    }
                  />
                </label>
              ))}
            </details>
          )}
          <button disabled={!inside || o.locked} onClick={() => ripple(cut)}>
            Ripple trim to cursor
          </button>
          <button
            disabled={!inside || o.locked || !s || s.lane !== 0}
            onClick={() => {
              try {
                change(linkedTrim(p, plan, index, cut));
              } catch (e) {
                window.dispatchEvent(
                  new CustomEvent("inktrail-notice", {
                    detail: e?.message || String(e),
                  }),
                );
              }
            }}
          >
            Linked ripple trim
          </button>
          <small>
            Shift later clips, cues, captions and audio starting at or after
            this clip’s old end. Spanning media keeps its duration.
          </small>
          <button
            disabled={
              !inside || o.video || o.locked || o.fadeOut || o.cycles > 1
            }
            onClick={split}
          >
            {o.actor || o.keys.length || o.motion?.length
              ? "Split animated clip"
              : "Split simple clip"}
          </button>
          <button
            disabled={
              !o.splitGroup ||
              o.splitGroup !== next?.splitGroup ||
              o.outPoint == null ||
              next?.inPoint !== o.outPoint ||
              next?.svg !== o.svg ||
              next?.image !== o.image ||
              next?.text !== o.text ||
              next?.lane !== o.lane
            }
            onClick={() =>
              change({
                items: items.flatMap((v) =>
                  v === next
                    ? []
                    : v === o
                      ? [
                          {
                            ...o,
                            duration: o.duration + next.duration,
                            hideAfter: next.hideAfter,
                            pause: next.pause,
                            outPoint: next.outPoint,
                          },
                        ]
                      : [v],
                ),
              })
            }
          >
            Rejoin adjacent parts
          </button>
          {o.actor && (
            <button
              onClick={() =>
                patch({
                  actor: { ...o.actor, action: "Walking" },
                  origin: pose(o),
                  motion: [{ f: 1, pose: { ...pose(o), x: o.x + o.w * 1.5 } }],
                  easing: "Linear",
                })
              }
            >
              Walk across frame
            </button>
          )}
        </>
      )}
    </section>
  );
}
