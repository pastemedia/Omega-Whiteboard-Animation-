import React from "react";
import {
  GraduationCap,
  Layers3,
  SkipBack,
  Play,
  Pause,
  SkipForward,
  Minus,
  Plus,
  Mic,
  Music2,
  Diamond,
} from "lucide-react";
import { trim, dragAudioTrack, trimAudioTrack } from "./workspace";
import { buffers, waveform } from "./audio";
import { B, thumb, timecode, cuts } from "./studio-ui";

export function TimelineBar({
  hasModal,
  lesson,
  Lesson,
  o,
  p,
  items,
  plan,
  cursor,
  total,
  play,
  toggle,
  seek,
  hint,
  Hint,
  scale,
  Scale,
  desk,
  DeskOpen,
  recording,
  waiting,
  M,
  record,
  prefs,
  track,
  A,
  choose,
  change,
  patch,
  Saved,
  V,
  scrollTimerRef,
  audioChannels,
  updateTrack,
}) {
  return (
    <footer inert={hasModal}>
      {lesson >= 0 && (
        <div className="lesson">
          <GraduationCap size={20} />
          <b>{lesson + 1} / 5</b>
          <span>
            {
              [
                "Choose Text in the tool bar. Replace ‘Your text’ in the Object inspector with your title.",
                "Open Library, search for ‘teacher’ and add a drawing. Drag it below your title.",
                "Open Camera, change Pitch and click Set camera. Choose Preview above to watch.",
                "Press Ctrl+S to save your project. You can reopen it from Project home.",
                "Choose Export and Save MP4 to share your animation.",
              ][lesson]
            }
          </span>
          <button disabled={!lesson} onClick={() => Lesson(lesson - 1)}>
            Back
          </button>
          {lesson < 4 && (
            <button className="primary" onClick={() => Lesson(lesson + 1)}>
              Next
            </button>
          )}
          <button onClick={() => Lesson(-1)}>
            {lesson === 4 ? "Finish" : "End tour"}
          </button>
        </div>
      )}
      <div className="transport">
        <B
          title="Move selected clip to a new track"
          disabled={!o || o.locked}
          onClick={() =>
            patch({
              lane: Math.max(0, ...plan.map((v) => v.lane)) + 1,
              at: cursor,
            })
          }
        >
          + Track
        </B>
        <B
          icon={Layers3}
          title="Production desk"
          active={desk}
          onClick={() => DeskOpen(!desk)}
        >
          Desk
        </B>
        <B icon={SkipBack} onClick={() => seek(0)} title="First frame" />
        <B
          cls="primary"
          icon={play ? Pause : Play}
          title="Play or pause"
          onClick={toggle}
        />
        <B icon={SkipForward} title="Last frame" onClick={() => seek(total)} />
        <code>
          {timecode(cursor)} <small>/ {timecode(total)}</small>
        </code>
        <span className="clipHint">{hint}</span>
        <B
          title="Zoom timeline out"
          icon={Minus}
          disabled={scale <= 45}
          onClick={() => Scale(scale / 2)}
        />
        <B
          title="Zoom timeline in"
          icon={Plus}
          disabled={scale >= 720}
          onClick={() => Scale(scale * 2)}
        />
        <B
          icon={Mic}
          active={recording}
          onClick={() => {
            M("Audio");
            record();
          }}
        >
          {waiting ? "Cancel" : recording ? "Stop" : "Record"}
        </B>
        <B icon={Music2} onClick={() => M("Audio")}>
          Audio
        </B>
      </div>
      <div className="timeline" data-rows={prefs.rowHeight}>
        <div
          className="tracks"
          style={{ minWidth: Math.max(1, total) * scale }}
          ref={track}
        >
          <input
            title="Scrub timeline"
            type="range"
            min="0"
            max={total || 1}
            value={cursor}
            step=".01"
            style={{
              backgroundImage:
                "repeating-linear-gradient(90deg, #5a616f 0 1px, transparent 1px " +
                Math.max(10, Math.round(scale / 4)) +
                "px)",
            }}
            onChange={(e) => seek(+e.target.value)}
          />
          <div className="camLane">
            {p.independentCamera && p.cameraCues?.length
              ? p.cameraCues.map((c, idx) => (
                  <button
                    key={idx}
                    title={"Camera cue · " + c.time.toFixed(2) + "s"}
                    style={{
                      left: (100 * c.time) / Math.max(1e-6, total) + "%",
                    }}
                    onClick={() => {
                      seek(c.time);
                      A("Camera");
                    }}
                  >
                    ◈
                  </button>
                ))
              : plan.map((v, i) =>
                  v.lane ? null : (
                    <button
                      key={items[i].id}
                      title={"Camera · " + items[i].name}
                      style={{
                        left: (100 * v.draw) / Math.max(1e-6, total) + "%",
                        width:
                          (100 * items[i].duration) / Math.max(1e-6, total) +
                          "%",
                      }}
                      onClick={() => {
                        choose(items[i]);
                        A("Camera");
                        seek(v.draw);
                      }}
                    >
                      ◈ {items[i].keys.length || ""}
                    </button>
                  ),
                )}
            {(p.markers || []).map((m) => (
              <button
                key={m.id}
                className="cue"
                style={{ left: (100 * m.at) / Math.max(0.1, total) + "%" }}
                title={m.name}
                onClick={() => seek(m.at)}
              >
                ▼
              </button>
            ))}
          </div>
          {[...new Set([0, ...plan.map((s) => s.lane)])]
            .sort((a, b) => a - b)
            .map((lane) => (
              <div
                key={lane}
                className="clips"
                data-lane={lane + 1}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  let id = e.dataTransfer.getData("text/plain"),
                    r = e.currentTarget.getBoundingClientRect();
                  const dragged = items.find((v) => v.id === id);
                  if (!dragged || dragged.locked) return;
                  change({
                    items: items.map((v) =>
                      v.id === id
                        ? {
                            ...v,
                            lane,
                            at: Math.max(
                              0,
                              Math.round(
                                ((e.clientX - r.left) / r.width) * total * 100,
                              ) / 100,
                            ),
                          }
                        : v,
                    ),
                  });
                }}
              >
                {items.map(
                  (a, i) =>
                    plan[i].lane === lane && (
                      <div
                        key={a.id}
                        className={"clip " + (a === o ? "selected" : "")}
                        style={{
                          left:
                            (plan[i].start / Math.max(1e-6, total)) * 100 + "%",
                          zIndex: a === o ? 2 : 1,
                          width:
                            ((plan[i].end - plan[i].start) * 100) /
                              Math.max(1e-6, total) +
                            "%",
                        }}
                        role="button"
                        tabIndex={0}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          choose(a);
                          DeskOpen(true);
                        }}
                        aria-label={a.name + " · " + a.duration + " seconds"}
                        onMouseEnter={() =>
                          Hint(a.name + " · " + a.duration + "s")
                        }
                        onMouseLeave={() => Hint("")}
                        onFocus={() => Hint(a.name + " · " + a.duration + "s")}
                        onBlur={() => Hint("")}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            e.stopPropagation();
                            choose(a);
                          }
                        }}
                        draggable
                        onDragStart={(e) =>
                          e.dataTransfer.setData("text/plain", a.id)
                        }
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const cut = e.dataTransfer.getData(
                            "application/x-ink-cut",
                          );
                          if (Object.hasOwn(cuts, cut)) {
                            e.stopPropagation();
                            if (lane || a.at != null || !i) {
                              Saved(
                                "Choose a sequential clip after the first shot",
                              );
                              return;
                            }
                            change({
                              items: items.map((v) =>
                                v === a ? { ...v, ...cuts[cut] } : v,
                              ),
                            });
                            return;
                          }
                          if (e.shiftKey) return;
                          e.stopPropagation();
                          let j = items.findIndex(
                            (v) =>
                              v.id === e.dataTransfer.getData("text/plain"),
                          );
                          if (j < 0 || items[j].locked) return;
                          if (plan[j].lane !== lane || items[j].at != null) {
                            change({
                              items: items.map((v, k) =>
                                k === j
                                  ? { ...v, lane, at: plan[i].start }
                                  : v,
                              ),
                            });
                            return;
                          }
                          let list = items.slice();
                          list.splice(i, 0, list.splice(j, 1)[0]);
                          change({ items: list });
                        }}
                        onClick={(e) => choose(a, e.shiftKey || e.ctrlKey)}
                        onDoubleClick={() => V(a.cam)}
                        title={a.name}
                      >
                        <span
                          className="trimGrip"
                          title="Drag to trim · Alt disables snapping"
                          draggable={true}
                          onDragStart={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                          onPointerDown={(e) =>
                            trim(
                              e,
                              a,
                              items,
                              scale,
                              change,
                              plan,
                              p.markers || [],
                              total,
                            )
                          }
                        />
                        <span className="laneNum">V{plan[i].lane + 1}</span>
                        <div className="mini">{thumb(a)}</div>
                        <div>
                          <b>{a.name}</b>
                          <small>{a.duration.toFixed(1)}s</small>
                        </div>
                        {[...a.keys, ...(a.motion || [])]
                          .filter(
                            (k) =>
                              k.f >= (a.inPoint ?? 0) &&
                              k.f <= (a.outPoint ?? 1),
                          )
                          .map((k, n) => (
                            <Diamond
                              key={n}
                              className="diamond"
                              size={9}
                              style={{
                                left:
                                  ((plan[i].draw -
                                    plan[i].start +
                                    ((k.f - (a.inPoint ?? 0)) /
                                      Math.max(
                                        1e-6,
                                        (a.outPoint ?? 1) - (a.inPoint ?? 0),
                                      )) *
                                      a.duration) /
                                    Math.max(
                                      1e-6,
                                      plan[i].end - plan[i].start,
                                    )) *
                                    100 +
                                  "%",
                              }}
                            />
                          ))}
                      </div>
                    ),
                )}
              </div>
            ))}
          {audioChannels.map((a) => {
            if (!a) return null;
            const srcDur = buffers.get(a.src)?.duration || a.trim + a.length;
            const maxLen = Math.max(0.1, srcDur - (a.trim || 0));
            return (
              <div
                key={a.id}
                title={a.name + " · Drag to reposition"}
                className={"wave " + a.role.toLowerCase()}
                style={{
                  marginLeft: (a.start / Math.max(1e-6, total)) * 100 + "%",
                  width: (a.length / Math.max(1e-6, total)) * 100 + "%",
                }}
                onPointerDown={(e) => {
                  if (e.target.closest?.(".trimGrip")) return;
                  dragAudioTrack(e, a, total, (patchData) =>
                    updateTrack(a.id, { ...a, ...patchData }),
                  );
                }}
                onClick={() => {
                  M("Audio");
                  clearTimeout(scrollTimerRef.current);
                  scrollTimerRef.current = setTimeout(
                    () =>
                      document
                        .getElementById("sound-" + a.id)
                        ?.scrollIntoView({ block: "nearest" }),
                    40,
                  );
                }}
              >
                <span
                  className="trimGrip"
                  title="Drag to trim audio end"
                  onPointerDown={(e) =>
                    trimAudioTrack(e, a, total, maxLen, (patchData) =>
                      updateTrack(a.id, { ...a, ...patchData }),
                    )
                  }
                />
                <span>
                  {a.role} · {a.name}
                </span>
                <svg
                  preserveAspectRatio="none"
                  viewBox={[
                    (220 * a.trim) / Math.max(1e-6, srcDur || 1),
                    0,
                    (220 * a.length) / Math.max(1e-6, srcDur || 1),
                    44,
                  ].join(" ")}
                >
                  <path d={waveform(a.src)} />
                </svg>
              </div>
            );
          })}
          <i style={{ left: (cursor / (total || 1)) * 100 + "%" }} />
        </div>
      </div>
    </footer>
  );
}
