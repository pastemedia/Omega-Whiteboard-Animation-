import React from "react";
import {
  FilePlus2,
  FolderOpen,
  GraduationCap,
  History,
  Lightbulb,
  BookOpen,
  Rocket,
  X,
} from "lucide-react";
import { Templates } from "./templates";
import { B, blank } from "./studio-ui";

const api = window.ink;

export const ProjectHub = React.memo(function ProjectHub({
  hub,
  setHub,
  library,
  opening,
  setOpening,
  fresh,
  open,
  guard,
  replace,
  current,
  p,
}) {
  return (
    <div className="modal">
      <div
        className="hub"
        role="dialog"
        aria-modal="true"
        aria-label="Project home"
      >
        <div className="row">
          <img src="./mark.svg" alt="" />
          <b>InkTrail Studio</b>
          <small>12.0 Professional</small>
          <button
            className="leave"
            title="Return to editor"
            aria-label="Return to editor"
            onClick={() => setHub("")}
          >
            <X size={18} />
          </button>
        </div>
        <h1>
          {hub === "start" ? "What will you draw today?" : "Recovery history"}
        </h1>
        {hub === "start" ? (
          <>
            <div className="row actions">
              <B cls="primary" icon={FilePlus2} onClick={() => fresh()}>
                New project
              </B>
              <B icon={FolderOpen} onClick={() => open()}>
                Open file
              </B>
              <B icon={GraduationCap} onClick={() => fresh(true)}>
                Guided tutorial
              </B>
              <B icon={History} onClick={() => setHub("history")}>
                Recovery ({library.copies.length})
              </B>
            </div>
            <h2>Templates</h2>
            {opening && <p role="status">Opening project…</p>}
            <div className="samples">
              {[
                [Lightbulb, "Big-Ideas", "Big ideas", "Handwritten titles"],
                [
                  BookOpen,
                  "Classroom",
                  "Classroom",
                  "Teaching with illustrations",
                ],
                [Rocket, "Lift-off", "Lift-off", "Motion and camera paths"],
              ].map(([Icon, id, name, desc]) => (
                <button
                  key={id}
                  disabled={opening}
                  onClick={() => open("template", id)}
                >
                  <Icon size={27} />
                  <strong>{name}</strong>
                  <small>{desc}</small>
                </button>
              ))}
            </div>
            <Templates
              choose={(make) =>
                guard(async () => {
                  setOpening(true);
                  try {
                    const next = await make();
                    if (current.current === p)
                      replace({ ...blank(), ...next }, false, true);
                  } finally {
                    setOpening(false);
                  }
                })
              }
            />
            <h2>Recent projects</h2>
            {!library.recent.length && (
              <p>Projects you save or open on this computer will appear here.</p>
            )}
            {library.recent.map((r) => (
              <button
                className="entry"
                key={r.file}
                title={r.file}
                disabled={opening}
                onClick={() => open("recent", r.file)}
              >
                {r.thumbnail && (
                  <img className="projectShot" alt="" src={r.thumbnail} />
                )}
                {r.name}
                <small>{r.file}</small>
              </button>
            ))}
          </>
        ) : (
          <>
            <div className="row">
              <button onClick={() => setHub("start")}>← Project home</button>
              <p>
                Up to five versions per session. Restore a copy and use Save as
                to keep it.
              </p>
            </div>
            {!library.copies.length && (
              <p>No recovery copies yet. Edit your board to create one.</p>
            )}
            {library.copies.map((c) => (
              <button
                className="entry"
                key={c.id}
                disabled={opening}
                onClick={() => open("copy", c.id)}
              >
                {c.name}
                <small>{new Date(c.time).toLocaleString()}</small>
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  );
});

export const AboutModal = React.memo(function AboutModal({
  info,
  setInfo,
  recording,
  guard,
  close,
}) {
  return (
    <div className="modal">
      <section
        className="dialog about"
        role="dialog"
        aria-modal="true"
        aria-label="About InkTrail Studio"
      >
        {info ? (
          <>
            <div className="row">
              <img src="./mark.svg" width="60" alt="" />
              <div>
                <strong>InkTrail Studio Professional</strong>
                <br />
                Version {info.version} · Windows x64
              </div>
            </div>
            <div>
              Author &nbsp; {info.author}
              <br />
              Publisher &nbsp; {info.publisher}
            </div>
            <label>
              <input
                type="checkbox"
                disabled={info.locked}
                checked={info.automatic}
                onChange={async (e) => {
                  await api.autoUpdates(e.target.checked);
                  setInfo(await api.about());
                }}
              />{" "}
              Automatically download updates
            </label>
            <div>
              Check GitHub at startup and daily. Installation requires your
              approval. Leave off to work offline.
            </div>
            <div role="status">{info.message}</div>
            <div className="row">
              <button
                className="primary"
                disabled={
                  info.locked || info.busy || (info.ready && recording)
                }
                onClick={() =>
                  info.ready
                    ? guard(() => api.installUpdate())
                    : api.checkUpdates()
                }
              >
                {info.ready ? "Run Windows Setup" : "Check for updates"}
              </button>
              <button onClick={close}>Close</button>
            </div>
          </>
        ) : (
          <>
            <p role="status">Loading InkTrail details…</p>
            <div className="row">
              <button onClick={close}>Close</button>
            </div>
          </>
        )}
      </section>
    </div>
  );
});
