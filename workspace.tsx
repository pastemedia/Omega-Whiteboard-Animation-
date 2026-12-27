import React, { useState, useRef, useEffect } from "react";
import { parse, clamp } from "./engine";
export function monitor(stage) {
  const channel = new BroadcastChannel("inktrail-monitor");
  let last = 0,
    pending = false,
    active = true;
  channel.onmessage = (e) => {
    if (e.data === "watch") last = Date.now();
  };
  const timer = setInterval(async () => {
    const c = stage.canvas;
    if (!last || pending || Date.now() - last > 2100 || !c.width || !c.height)
      return;
    pending = true;
    try {
      const bitmap = await createImageBitmap(c, {
        resizeWidth: Math.min(c.width, 1280),
      });
      try {
        if (active) channel.postMessage(bitmap);
      } finally {
        bitmap.close();
      }
    } catch {
      /* Ignore transient canvas/context capture errors while monitor watches. */
    } finally {
      pending = false;
    }
  }, 50);
  return () => {
    active = false;
    clearInterval(timer);
    channel.close();
  };
}
export function HoverArt({ svg }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!svg) return;
    const { w, h, paths } = parse(svg),
      c = ref.current,
      x = c.getContext("2d");
    if (!(w > 0 && h > 0)) return;
    x.reset();
    const scale = Math.min(c.width / w, c.height / h);
    x.translate((c.width - w * scale) / 2, (c.height - h * scale) / 2);
    x.scale(scale, scale);
    x.lineCap = x.lineJoin = "round";
    let start = performance.now(),
      id;
    const total = paths.reduce((sum, a) => sum + a.len, 0);
    function frame(now) {
      let left = clamp((now - start) / 1950, 0, 1) * total;
      x.clearRect(-w, -h, w * 3, h * 3);
      for (const a of paths) {
        if (left <= 0) break;
        x.globalAlpha = a.opacity;
        if (left >= a.len && a.fill !== "none") {
          x.fillStyle = a.fill;
          x.fill(a.line, a.rule);
        }
        if (a.stroke !== "none" || left < a.len) {
          x.strokeStyle = a.stroke === "none" ? a.fill : a.stroke;
          x.lineWidth = a.stroke === "none" ? w / 100 : a.width;
          x.setLineDash(left >= a.len ? [] : [left, a.len + 1]);
          x.stroke(a.line);
        }
        left -= a.len;
      }
      if (now - start < 1950) id = requestAnimationFrame(frame);
    }
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [svg]);
  return <canvas className="hoverInk" width="320" height="320" ref={ref} />;
}
export function InlineType({ o, box, apply, close }) {
  const [value, V] = useState(o.text),
    done = useRef(false);
  function end(commit) {
    if (done.current) return;
    done.current = true;
    if (commit) {
      if (!value.trim()) {
        window.dispatchEvent(
          new CustomEvent("inktrail-notice", {
            detail: "Text cannot be empty — restored previous text",
          }),
        );
      } else if (value !== o.text) {
        apply(value);
      }
    }
    close();
  }
  const x = Math.min(...box.map((p) => p[0])),
    y = Math.min(...box.map((p) => p[1]));
  return (
    <textarea
      className="inlineType"
      aria-label="Edit on board"
      autoFocus
      value={value}
      style={{
        top: Math.max(0, y),
        left: Math.max(0, x),
        width: Math.max(150, Math.max(...box.map((p) => p[0])) - x),
        fontSize: clamp(
          Math.hypot(box[3][0] - box[0][0], box[3][1] - box[0][1]) * 0.55,
          16,
          48,
        ),
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") end(false);
        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
          e.preventDefault();
          end(true);
        }
      }}
      onBlur={() => end(true)}
      onChange={(e) => V(e.target.value)}
    />
  );
}
export function computeTrimDuration(
  baseDuration,
  deltaPx,
  pxPerSec,
  at,
  points = [],
  bypassSnap = false,
) {
  const rate = pxPerSec > 0 ? pxPerSec : 1;
  let duration = Math.max(0.1, baseDuration + deltaPx / rate);
  if (!bypassSnap) {
    for (const target of points) {
      if (target - at >= 0.1 && Math.abs(target - at - duration) * rate < 6) {
        duration = target - at;
        break;
      }
    }
  }
  return Math.round(duration * 100) / 100;
}
export function trim(e, item, items, scale, change, plan, markers, total = 0) {
  e.stopPropagation();
  e.preventDefault();
  if (item.locked) return;
  const start = e.clientX,
    handle = e.currentTarget,
    clip = handle.parentElement,
    base = clip.getBoundingClientRect().width;
  const laneWidth = clip.parentElement?.getBoundingClientRect().width || 0;
  const pxPerSec = total > 0 && laneWidth > 0 ? laneWidth / total : scale;
  let duration = item.duration;
  const at = plan[items.indexOf(item)].draw;
  const points = [
    ...markers.map((m) => m.at),
    ...plan.flatMap((s) => [s.start, s.end]),
  ];
  const ac = new AbortController();
  const old = clip.style.width;
  clip.classList.add("trimming");
  const finish = (event) => {
    ac.abort();
    clip.classList.remove("trimming");
    clip.style.width = old;
    delete handle.dataset.value;
    if (
      event?.type === "pointerup" &&
      handle.isConnected &&
      duration !== item.duration
    )
      change({
        items: items.map((v) => (v === item ? { ...item, duration } : v)),
      });
  };
  const move = (event) => {
    if (!handle.isConnected || !clip.isConnected) {
      finish(null);
      return;
    }
    duration = computeTrimDuration(
      item.duration,
      event.clientX - start,
      pxPerSec,
      at,
      points,
      event.altKey,
    );
    clip.style.width =
      Math.max(12, base + (duration - item.duration) * pxPerSec) + "px";
    handle.dataset.value = duration + "s";
  };
  window.addEventListener("pointermove", move, { signal: ac.signal });
  window.addEventListener("pointerup", finish, { signal: ac.signal });
  window.addEventListener("pointercancel", finish, { signal: ac.signal });
}
export function Display({ prefs, savePrefs }) {
  return (
    <details>
      <summary>Workspace tools</summary>
      <div className="row">
        <button onClick={() => window.ink.monitor()}>Program monitor</button>
        <label>
          Playback resolution
          <select
            value={prefs.resolution || "Auto"}
            onChange={(e) => savePrefs({ resolution: e.target.value })}
          >
            {["Auto", "Full", "Half", "Quarter"].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          Panel size
          <select
            value={prefs.uiSize || "Standard"}
            onChange={(e) => savePrefs({ uiSize: e.target.value })}
          >
            {["Compact", "Standard", "Large"].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="row">
        {["rulers", "hoverPreview", "largeTiles", "floatInspector"].map(
          (key, i) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={!!prefs[key]}
                onChange={(e) => savePrefs({ [key]: e.target.checked })}
              />
              {
                [
                  "Rulers",
                  "Preview on hover",
                  "Large tiles",
                  "Float inspector",
                ][i]
              }
            </label>
          ),
        )}
      </div>
      <div className="row">
        {["Library", "Cast", "Audio", "Studio", "Trace", "Camera"].map(
          (k, i) => (
            <label key={k}>
              {k}
              <select
                aria-label={k + " shortcut"}
                value={prefs.keys?.[k] ?? i + 1}
                onChange={(e) => {
                  const keys = Object.fromEntries(
                    [
                      "Library",
                      "Cast",
                      "Audio",
                      "Studio",
                      "Trace",
                      "Camera",
                    ].map((v, j) => [v, prefs.keys?.[v] ?? j + 1]),
                  );
                  const match = Object.keys(keys).find(
                    (v) => keys[v] === +e.target.value,
                  );
                  if (match) keys[match] = keys[k];
                  keys[k] = +e.target.value;
                  savePrefs({ keys });
                }}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                  <option value={n} key={n}>
                    Alt+{n}
                  </option>
                ))}
              </select>
            </label>
          ),
        )}
      </div>
    </details>
  );
}

export function computeAudioMove(baseStart, deltaPx, pxPerSec) {
  return Math.max(
    0,
    Math.round((baseStart + deltaPx / Math.max(1e-6, pxPerSec)) * 100) / 100,
  );
}

export function computeAudioTrim(baseLength, deltaPx, pxPerSec, maxLength) {
  return (
    Math.round(
      clamp(
        baseLength + deltaPx / Math.max(1e-6, pxPerSec),
        0.1,
        Math.max(0.1, maxLength),
      ) * 100,
    ) / 100
  );
}

export function dragAudioTrack(e, track, total, updateTrack) {
  if (e.button !== 0) return;
  const el = e.currentTarget;
  const trackWidth = el.parentElement?.getBoundingClientRect().width || 0;
  if (!(total > 0 && trackWidth > 0)) return;
  const pxPerSec = trackWidth / total;
  const startX = e.clientX;
  const origMargin = el.style.marginLeft;
  let moved = false;
  let nextStart = track.start;
  const ac = new AbortController();
  const finish = (ev) => {
    ac.abort();
    el.style.marginLeft = origMargin;
    el.classList.remove("dragging");
    if (ev?.type === "pointerup" && moved && nextStart !== track.start) {
      updateTrack({ start: nextStart });
    }
  };
  const move = (ev) => {
    const dx = ev.clientX - startX;
    if (!moved && Math.abs(dx) < 3) return;
    moved = true;
    el.classList.add("dragging");
    nextStart = computeAudioMove(track.start, dx, pxPerSec);
    el.style.marginLeft = (nextStart / Math.max(1e-6, total)) * 100 + "%";
  };
  window.addEventListener("pointermove", move, { signal: ac.signal });
  window.addEventListener("pointerup", finish, { signal: ac.signal });
  window.addEventListener("pointercancel", finish, { signal: ac.signal });
}

export function trimAudioTrack(e, track, total, maxLength, updateTrack) {
  e.stopPropagation();
  e.preventDefault();
  const handle = e.currentTarget;
  const wave = handle.parentElement;
  const trackWidth = wave?.parentElement?.getBoundingClientRect().width || 0;
  if (!(total > 0 && trackWidth > 0)) return;
  const pxPerSec = trackWidth / total;
  const startX = e.clientX;
  const origWidth = wave.style.width;
  let nextLength = track.length;
  const ac = new AbortController();
  wave.classList.add("trimming");
  const finish = (ev) => {
    ac.abort();
    wave.classList.remove("trimming");
    wave.style.width = origWidth;
    delete handle.dataset.value;
    if (ev?.type === "pointerup" && nextLength !== track.length) {
      updateTrack({ length: nextLength });
    }
  };
  const move = (ev) => {
    nextLength = computeAudioTrim(
      track.length,
      ev.clientX - startX,
      pxPerSec,
      maxLength,
    );
    wave.style.width = (nextLength / Math.max(1e-6, total)) * 100 + "%";
    handle.dataset.value = nextLength.toFixed(2) + "s";
  };
  window.addEventListener("pointermove", move, { signal: ac.signal });
  window.addEventListener("pointerup", finish, { signal: ac.signal });
  window.addEventListener("pointercancel", finish, { signal: ac.signal });
}

