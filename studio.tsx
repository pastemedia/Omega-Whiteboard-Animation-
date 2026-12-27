import { GapReview } from "./gap-review";
import { slides, vectors, webBook, editorial } from "./delivery";
import { prepareGrips, loadGrip, photos, variants } from "./photo-grips";
import { HandShelf, MarkerShelf } from "./figures";
import { checkValue, voiceEdges } from "./fidelity";
import { CanvasCues } from "./direction";
import { monitor, HoverArt, InlineType, trim } from "./workspace";
import { checkpoints } from "./checkpoints";
import { Queue, Desk, Mixer, Nodes } from "./professional";
import { registerHand, pruneHands, grips, pens } from "./hands";
import { smoothLine, ControlRoom, Storyboard, LetterPad } from "./workbench";
import { Cast, StrokeEditor, Local, WaveEdit } from "./atelier";
import {
  Users,
  PanelsTopLeft,
  Sparkles,
  Eye,
  EyeOff,
  Lock,
  Unlock,
} from "lucide-react";
import { storyboardPDF } from "./proof";
import { directorCamera } from "./motion";
import { CameraTrack, Directions, Flight, PenKeys } from "./direction";
import { travel, TracePanel } from "./trace";
import { channels } from "./audio";
import { recognize, saveSRT, parseSRT } from "./speech";
import { pose } from "./motion";
import {
  omegaPack,
  unpackProject,
  videos,
  loadVideo,
  syncVideos,
  releaseVideos,
} from "./interchange";
import { ScanLine } from "lucide-react";
import { drawHand, handTypes, tones, cuffs, polish } from "./hands";
import React, {
  useState as state,
  useRef as ref,
  useEffect as effect,
  useLayoutEffect,
  useMemo,
} from "react";
import { createRoot } from "react-dom/client";
import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import {
  House,
  GraduationCap,
  History,
  Rocket,
  BookOpen,
  Lightbulb,
  MousePointer2,
  Hand,
  Pencil,
  Type,
  Shapes,
  Library,
  Camera,
  Volume2,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Undo2,
  Redo2,
  Plus,
  Minus,
  Maximize,
  Trash2,
  Copy,
  Download,
  Save,
  FolderOpen,
  ImagePlus,
  Star,
  Search,
  Upload,
  Mic,
  X,
  Grid2x2,
  RotateCcw,
  Square,
  Diamond,
  ChevronDown,
  FlipHorizontal,
  FlipVertical,
  Settings2,
  Layers3,
  Frame,
  Music2,
  FilePlus2,
  Check,
  Scissors,
} from "lucide-react";
import {
  Stage,
  home,
  create,
  uid,
  clamp,
  label,
  cameraAt,
  schedule,
  ink,
  loadImage,
  pruneImages,
  parse,
  split,
} from "./engine";
import {
  audio,
  buffers,
  pruneAudio,
  read,
  decode,
  wav,
  mix,
  waveform,
} from "./audio";
import { scripts, handwriting } from "./lettering";
import { Templates } from "./templates";
const api = window.ink;
const blank = () => ({
  version: 2,
  name: "Untitled board",
  items: [],
  hand: "Marker",
  profile: "Adult",
  skin: "#f3bc90",
  width: 1920,
  height: 1080,
  fps: 30,
  duck: true,
});
const timecode = (t) =>
  [Math.floor(t / 60), Math.floor(t % 60), Math.floor(t * 100) % 100]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
function notify(message) {
  const text =
    typeof message === "string"
      ? message
      : message?.message || String(message || "Unexpected error");
  window.dispatchEvent(new CustomEvent("inktrail-notice", { detail: text }));
}
const isTextEntry = (el) => {
  if (!el) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag !== "INPUT") return false;
  const type = (el.type || "text").toLowerCase();
  return ![
    "range",
    "checkbox",
    "radio",
    "button",
    "submit",
    "reset",
    "color",
    "file",
  ].includes(type);
};
const describe = (e) => notify(e);
window.addEventListener("unhandledrejection", (e) => {
  e.preventDefault();
  describe(e.reason);
});
function B({
  icon: Icon,
  title,
  onClick,
  active,
  children,
  cls = "",
  ...rest
}) {
  return (
    <button
      title={title}
      aria-label={title}
      className={cls + (active ? " active" : "")}
      onClick={onClick}
      {...rest}
    >
      {Icon && <Icon size={17} strokeWidth={1.8} />}
      {children}
    </button>
  );
}
function N({ label, value, set, min = -1e7, max = 1e7, step = 1 }) {
  const num = Number.isFinite(value) ? value : 0;
  let [v, V] = state("" + num);
  effect(() => V("" + Number(num.toFixed(3))), [num]);
  return (
    <label>
      {label}
      <input
        type="number"
        value={v}
        step={step}
        min={min}
        max={max}
        onChange={(e) => {
          V(e.target.value);
          if (
            e.target.value !== "" &&
            +e.target.value >= min &&
            +e.target.value <= max
          )
            set(+e.target.value);
        }}
        onBlur={() => V("" + num)}
      />
    </label>
  );
}
function Select({ label, value, list, set }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {list.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}
function image(svg) {
  if (!/<svg[^>]+xmlns=/.test(svg))
    svg = svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
const thumbnails = new Map();
function cacheThumbnail(key, val) {
  if (thumbnails.has(key)) thumbnails.delete(key);
  thumbnails.set(key, val);
  if (thumbnails.size > 200) thumbnails.delete(thumbnails.keys().next().value);
}
function Thumbnail({ src }) {
  const [url, setUrl] = state(thumbnails.get(src) || src);
  effect(() => {
    if (thumbnails.has(src)) {
      const hit = thumbnails.get(src);
      cacheThumbnail(src, hit);
      setUrl(hit);
      return;
    }
    setUrl(src);
    let alive = true;
    let im = new Image();
    im.onload = () => {
      if (!alive) return;
      let c = document.createElement("canvas");
      let scale = 160 / Math.max(im.width, im.height);
      if (!Number.isFinite(scale)) return;
      c.width = Math.max(1, Math.round(im.width * scale));
      c.height = Math.max(1, Math.round(im.height * scale));
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      let webp = c.toDataURL("image/webp", 0.95);
      cacheThumbnail(src, webp);
      setUrl(webp);
    };
    im.src = src;
    return () => {
      alive = false;
      im.onload = null;
      im.src = "";
    };
  }, [src]);
  return <img draggable="false" src={url} />;
}
const SvgThumb = React.memo(function SvgThumb({ svg }) {
  const src = useMemo(() => image(svg), [svg]);
  return <Thumbnail src={src} />;
});
function thumb(o) {
  if (o.video) return <strong>Video</strong>;
  if (o.svg) return <SvgThumb svg={o.svg} />;
  return o.image ? <Thumbnail src={o.image} /> : <strong>{o.text}</strong>;
}
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error)
      return (
        <div className="modal">
          <div className="dialog">
            <h2>Something went wrong</h2>
            <p>{this.state.error.message || String(this.state.error)}</p>
            <button onClick={() => this.setState({ error: null })}>
              Retry
            </button>
          </div>
        </div>
      );
    return this.props.children;
  }
}
function pack(p) {
  const board = strToU8(JSON.stringify(p));
  return zipSync(
    { "board.json": board, "board.crc32": strToU8(checkValue(board)) },
    { level: 3 },
  );
}
const LibraryPanel = React.memo(
  function LibraryPanel({ catalog, prefs, save, add, preview, swap, target }) {
    const [replace, Replace] = state("");
    const [meaning, Meaning] = state(null),
      [searching, Searching] = state(false);
    const [license, License] = state(""),
      [importInfo, ImportInfo] = state("");
    const [shelf, Shelf] = state(""),
      [label, Label] = state("");
    const shelves = prefs.shelves || [],
      active = shelves.find((a) => a.id === shelf);
    function assign(id) {
      save({
        shelves: shelves.map((v) =>
          v !== active
            ? v
            : {
                ...v,
                ids: v.ids.includes(id)
                  ? v.ids.filter((x) => x !== id)
                  : [id, ...v.ids],
              },
        ),
      });
    }
    const [hover, Hover] = state("");
    const [mono, setMono] = state(false),
      [q, Q] = state(""),
      [filter, F] = state("All"),
      [cat, C] = state("All categories"),
      [results, R] = state(null),
      [limit, L] = state(48),
      [loaded, D] = state({}),
      [collection, K] = state("All artwork");
    let all = [...(prefs.mine || []), ...catalog],
      categories = [...new Set(all.map((o) => o.category))].sort();
    effect(() => {
      let active = true;
      if (q.trim())
        api.search(q).then((ids) => {
          if (active) R(new Set(ids));
        });
      else R(null);
      return () => {
        active = false;
      };
    }, [q]);
    let items = all.filter(
      (o) =>
        (!results ||
          results.has(o.id) ||
          o.name.toLowerCase().includes(q.toLowerCase())) &&
        (filter === "All" || filter === o.style) &&
        (cat === "All categories" || cat === o.category) &&
        (collection === "All artwork" ||
          shelves.some(
            (s) => "Set · " + s.name === collection && s.ids.includes(o.id),
          ) ||
          (collection === "My library"
            ? o.svg
            : (collection === "Favourites"
                ? prefs.favs
                : collection === "Recent"
                  ? prefs.recent
                  : []
              )?.includes(o.id))),
    );
    if (collection === "Recent")
      items.sort(
        (a, b) => prefs.recent.indexOf(a.id) - prefs.recent.indexOf(b.id),
      );
    if (meaning?.query === q && collection === "All artwork") {
      const ranks = new Map(meaning.ids.map((id, i) => [id, i]));
      items = catalog
        .filter(
          (a) =>
            ranks.has(a.id) &&
            (filter === "All" || filter === a.style) &&
            (cat === "All categories" || cat === a.category),
        )
        .sort((a, b) => ranks.get(a.id) - ranks.get(b.id));
    }
    let visible = items.slice(0, limit),
      ids = visible.filter((o) => !o.svg && !loaded[o.id]).map((o) => o.id);
    effect(() => {
      if (!ids.length) return;
      let alive = true;
      api
        .art(ids)
        .then((s) => {
          if (alive)
            D((old) => ({
              ...old,
              ...Object.fromEntries(ids.map((id, i) => [id, s[i]])),
            }));
        })
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, [ids.join(",")]);
    effect(() => L(48), [q, filter, cat, collection]);
    async function importFiles(e) {
      const seen = new Set((prefs.mine || []).map((a) => a.svg));
      let mine = [],
        bad = [],
        skipped = 0;
      const source = license.trim();
      for (let file of e.target.files)
        if (/\.svg$/i.test(file.name)) {
          try {
            let svg = await file.text();
            if (seen.has(svg)) {
              skipped++;
              continue;
            }
            parse(svg);
            seen.add(svg);
            mine.push({
              id: uid(),
              svg,
              name: file.name.slice(0, -4),
              source,
              category:
                file.webkitRelativePath.split("/").length > 1
                  ? file.webkitRelativePath.split("/")[0]
                  : "Imports",
              style: "Personal",
            });
          } catch {
            bad.push(file.name);
          }
        }
      ImportInfo(mine.length + " added · " + skipped + " duplicates skipped");
      save({ mine: [...mine, ...(prefs.mine || [])] });
      K("My library");
      C("All categories");
      F("All");
      Q("");
      e.target.value = "";
      if (bad.length) notify("Skipped unsupported files " + bad.join(", "));
    }
    return (
      <>
        <h2>
          Illustrations <small>{items.length.toLocaleString()}</small>
        </h2>
        <div className="search">
          <Search size={16} />
          <input
            placeholder="Search illustrations"
            value={q}
            onChange={(e) => {
              Meaning(null);
              Q(e.target.value);
            }}
          />
        </div>
        {q.trim() && (
          <button
            disabled={searching}
            onClick={async () => {
              if (meaning?.query === q) {
                Meaning(null);
                return;
              }
              Searching(true);
              try {
                const [ids] = await api.offline("semantic", [q]);
                K("All artwork");
                C("All categories");
                F("All");
                Meaning({ ids, query: q });
              } catch (err) {
                describe(err);
              } finally {
                Searching(false);
              }
            }}
          >
            {searching
              ? "Searching offline…"
              : meaning?.query === q
                ? "Return to keywords"
                : "Find related artwork · local AI"}
          </button>
        )}
        <div className="row">
          <Select
            list={[
              "All artwork",
              "Favourites",
              "Recent",
              "My library",
              ...shelves.map((v) => "Set · " + v.name),
            ]}
            value={collection}
            set={K}
          />
          <Select
            list={["All categories", ...categories]}
            value={cat}
            set={C}
          />
        </div>
        <details className="sets12">
          <summary>
            Artwork sets
            {active ? " · " + active.name + " (" + active.ids.length + ")" : ""}
          </summary>
          <div className="row">
            <input
              placeholder="New artwork set"
              aria-label="New artwork set"
              value={label}
              maxLength={42}
              onChange={(e) => Label(e.target.value)}
            />
            <button
              disabled={
                !label.trim() ||
                shelves.some(
                  (v) => v.name.toLowerCase() === label.trim().toLowerCase(),
                )
              }
              onClick={() => {
                const id = uid();
                save({
                  shelves: [...shelves, { id, name: label.trim(), ids: [] }],
                });
                Shelf(id);
                Label("");
              }}
            >
              Create set
            </button>
          </div>
          <select
            aria-label="Active artwork set"
            value={shelf}
            onChange={(e) => Shelf(e.target.value)}
          >
            <option value="">Choose a set</option>
            {shelves.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} · {v.ids.length}
              </option>
            ))}
          </select>
          {active && (
            <>
              <small>
                Shift-click a drawing to add or remove it. A tick marks members.
              </small>
              <div className="row">
                <button
                  onClick={() => {
                    Meaning(null);
                    C("All categories");
                    F("All");
                    Q("");
                    K("Set · " + active.name);
                  }}
                >
                  View set
                </button>
                <button
                  onClick={() => {
                    if (
                      confirm("Remove this set? Artwork stays in your library.")
                    ) {
                      save({ shelves: shelves.filter((v) => v !== active) });
                      K("All artwork");
                      Shelf("");
                    }
                  }}
                >
                  Delete set
                </button>
              </div>
            </>
          )}
        </details>
        <div className="row tabs">
          {["All", "Sketch", "Outline", "Colour"].map((f) => (
            <B key={f} active={f === filter} onClick={() => F(f)}>
              {f}
            </B>
          ))}
        </div>
        {target && (
          <label>
            <input
              type="checkbox"
              checked={replace === target.id}
              onChange={(e) => Replace(e.target.checked ? target.id : "")}
            />{" "}
            Replace selected artwork on next click
          </label>
        )}
        <div className="row">
          {["Semiflat", "Story cast"].map(term => (
            <B key={term} active={q === term} onClick={() => {
              Q(q === term ? "" : term);
              C("All categories"); F("All"); Meaning(null); K("All artwork");
              setMono(false);
            }}>{term === "Semiflat" ? "Semi-flat scenes" : term}</B>
          ))}
        </div>
        <div className="row artShortcuts">
          {[
            ["Poses", "Character poses"],
            ["Faces", "Expressions"],
            ["Actions", "Character activities"],
            ["Scenes", "Scenes"],
          ].map(([n, c]) => (
            <B
              key={c}
              active={cat === c}
              onClick={() => {
                C(cat === c ? "All categories" : c);
                F(c === "Scenes" ? "All" : "Sketch");
                Q("");
                Meaning(null);
                K("All artwork");
              }}
            >
              {n}
            </B>
          ))}
        </div>
        <label>
          <input
            type="checkbox"
            checked={mono}
            onChange={(e) => setMono(e.target.checked)}
          />{" "}
          Black-and-white sketches
        </label>
        <div className="scroll">
          <div className="tiles" data-large={prefs.largeTiles}>
            {visible.map((v) => {
              let o = { ...v, svg: v.svg || loaded[v.id] },
                fav = prefs.favs?.includes(o.id);
              if (mono && o.style === "Sketch" && o.svg)
                o.svg = o.svg
                  .replace(/fill="#(?!243147)[0-9a-f]{6}"/gi, 'fill="#ffffff"')
                  .replaceAll("#243147", "#161616")
                  .replaceAll("#192743", "#161616");
              return (
                <div
                  key={o.id}
                  role="button"
                  tabIndex={0}
                  aria-label={o.source ? o.name + " · " + o.source : o.name}
                  title={o.source ? o.name + " · " + o.source : o.name}
                  className={o.category === "Scenes" ? "tile scenic" : "tile"}
                  onPointerEnter={() => prefs.hoverPreview && Hover(o.id)}
                  onPointerLeave={() => Hover("")}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    Meaning(null);
                    Q(o.name.split(" ")[0]);
                    C(o.category);
                    K("All artwork");
                  }}
                  draggable={!!o.svg}
                  onDragStart={(e) =>
                    e.dataTransfer.setData("application/ink", JSON.stringify(o))
                  }
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      if (active && e.shiftKey) {
                        assign(o.id);
                        return;
                      }
                      if (!o.svg) return;
                      if (target && replace === target.id) {
                        swap(o);
                        Replace("");
                      } else add(o);
                    }
                  }}
                  onClick={(e) => {
                    if (active && e.shiftKey) {
                      assign(o.id);
                      return;
                    }
                    if (!o.svg) return;
                    if (target && replace === target.id) {
                      swap(o);
                      Replace("");
                    } else add(o);
                  }}
                >
                  {active?.ids.includes(o.id) && (
                    <span className="member12">✓</span>
                  )}
                  {o.svg &&
                    (o.id === hover ? <HoverArt svg={o.svg} /> : thumb(o))}
                  {o.style === "Personal" && (
                    <B
                      cls="delMine"
                      title="Remove imported artwork"
                      icon={Trash2}
                      onClick={(e) => {
                        e.stopPropagation();
                        save({
                          mine: (prefs.mine || []).filter((x) => x.id !== o.id),
                        });
                      }}
                    />
                  )}
                  <B
                    title="Favourite"
                    active={fav}
                    icon={Star}
                    onClick={(e) => {
                      e.stopPropagation();
                      save({
                        favs: fav
                          ? prefs.favs.filter((x) => x !== o.id)
                          : [o.id, ...(prefs.favs || [])],
                      });
                    }}
                  />
                  <B
                    title="Preview drawing"
                    icon={Eye}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (o.svg) preview(o);
                    }}
                  />
                </div>
              );
            })}
          </div>
          {!visible.length && (
            <p>No matches. Try a different category or import SVGs.</p>
          )}
          {visible.length < items.length && (
            <B cls="wide" onClick={() => L(limit + 48)}>
              Show more
            </B>
          )}
        </div>
        <details>
          <summary>Artwork credits</summary>
          <input
            aria-label="Source and licence"
            placeholder="Source and licence for next imports"
            maxLength={250}
            value={license}
            onChange={(e) => License(e.target.value)}
          />
        </details>
        {importInfo && <small role="status">{importInfo}</small>}
        <div className="row">
          <label className="file">
            <Upload /> Import SVG
            <input type="file" multiple accept=".svg" onChange={importFiles} />
          </label>
          <label className="file">
            <FolderOpen /> Folder
            <input
              type="file"
              multiple
              webkitdirectory=""
              onChange={importFiles}
            />
          </label>
        </div>
      </>
    );
  },
  (a, b) =>
    a.target === b.target &&
    a.catalog === b.catalog &&
    a.prefs === b.prefs &&
    a.project === b.project &&
    a.view === b.view,
);
function HandPanel({ p, change, prefs, savePrefs }) {
  const canvas = ref(null),
    [name, Name] = state("My hand");
  effect(() => {
    let alive = true;
    loadGrip(p.profile).then(() => {
      if (!alive || !canvas.current) return;
      const ctx = canvas.current.getContext("2d");
      ctx.reset();
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 500, 290);
      const left = p.side === "Left";
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#28364e";
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(left ? 488 : 12, 102);
      ctx.quadraticCurveTo(left ? 465 : 35, 78, left ? 434 : 66, 102);
      ctx.stroke();
      drawHand(ctx, left ? 434 : 66, 102, p, 1.12);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, [p]);
  function field(key, label, list, fallback) {
    return (
      <Select
        label={label}
        list={list}
        value={p[key] || fallback}
        set={(val) => change({ [key]: val })}
      />
    );
  }
  return (
    <div className="handPanel">
      {(photos.includes(p.profile) || variants.includes(p.profile)) && (
        <label>
          <input
            type="checkbox"
            checked={!!p.bareWrist}
            onChange={(e) => change({ bareWrist: e.target.checked })}
          />
          Bare wrist
        </label>
      )}
      <MarkerShelf {...{ p, change }} />
      <HandShelf {...{ p, change }} />
      {field(
        "stitch",
        "Illustrated cuff",
        ["Plain", "Twin stripe", "Woven", "Check"],
        "Plain",
      )}
      <label>
        Hand entrance
        <select
          value={p.arrival || "Immediate"}
          onChange={(e) => change({ arrival: e.target.value })}
        >
          {["Immediate", "Fade", "Slide", "Reach", "Swing"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <N
        label="Pen lift %"
        min={0}
        max={200}
        value={p.liftHeight ?? 100}
        set={(liftHeight) => change({ liftHeight })}
      />
      <label>
        Wrist motion
        <select
          value={p.wristMode || "Classic"}
          onChange={(e) => change({ wristMode: e.target.value })}
        >
          {["Classic", "Steady", "Expressive", "Edge aware"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <h2>Drawing hand</h2>
      {field(
        "gripBuild",
        "Silhouette",
        ["Standard", "Slender", "Broad", "Short"],
        "Standard",
      )}
      <label>
        <input
          type="checkbox"
          checked={!!p.contact}
          onChange={(e) => change({ contact: e.target.checked })}
        />{" "}
        Pen contact shadow
      </label>
      <canvas ref={canvas} width="500" height="290" />
      {field(
        "hand",
        "Tool",
        [
          "Marker",
          "Pen",
          "Pencil",
          "Chalk",
          "Brush",
          "Fountain",
          ...Object.keys(pens),
          "Hidden",
        ],
        "Marker",
      )}
      {field(
        "profile",
        "Hand type",
        p.customHand ? [...handTypes, "Custom"] : handTypes,
        "Classic",
      )}
      <details>
        <summary>Grip and custom hand</summary>
        <N
          label="Wrist movement"
          min={0}
          max={2}
          step={0.1}
          value={p.flex ?? 1}
          set={(flex) => change({ flex })}
        />
        {field("hold", "Illustrated grip", Object.keys(grips), "Balanced")}
        {p.customHand && (
          <button
            onClick={async () => {
              const customHand = await api.offline("portrait", p.customHand);
              registerHand(customHand, await loadImage(customHand));
              change({ customHand, profile: "Custom" });
            }}
          >
            Remove hand background
          </button>
        )}
        <N
          label="Grip angle"
          value={p.gripAngle || 0}
          min={-90}
          max={90}
          set={(gripAngle) => change({ gripAngle })}
        />
        <label className="file">
          Import transparent hand
          <input
            type="file"
            accept="image/png,image/webp,image/jpeg"
            onChange={async (e) => {
              const file = e.target.files[0];
              e.target.value = "";
              if (!file) return;
              const customHand = await read(file);
              registerHand(customHand, await loadImage(customHand));
              change({ customHand, profile: "Custom" });
            }}
          />
        </label>
        {p.customHand && (
          <>
            <p>Click the pen tip to align it with the drawing.</p>
            <div
              className="nibTarget"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                change({
                  profile: "Custom",
                  nibX: (100 * (e.clientX - r.left)) / r.width,
                  nibY: (100 * (e.clientY - r.top)) / r.height,
                });
              }}
            >
              <img alt="Calibrate pen tip" src={p.customHand} />
              <span
                style={{
                  left: (p.nibX ?? 10) + "%",
                  top: (p.nibY ?? 42) + "%",
                }}
              />
            </div>
          </>
        )}
        {p.customHand &&
          ["X", "Y"].map((axis, i) => (
            <N
              key={axis}
              label={"Nib " + axis + " %"}
              value={p["nib" + axis] ?? [10, 42][i]}
              min={0}
              max={100}
              step={0.1}
              set={(v) => change({ ["nib" + axis]: v })}
            />
          ))}
      </details>
      <div className="fields">
        <label>
          <input
            type="checkbox"
            checked={!!p.autoSide}
            onChange={(e) => change({ autoSide: e.target.checked })}
          />
          Switch hands for drawings near edges
        </label>
        {field("side", "Writing side", ["Right", "Left"], "Right")}
        <N
          label="Size %"
          value={p.handSize || 100}
          min={50}
          max={125}
          set={(handSize) => change({ handSize })}
        />
      </div>
      {(p.profile?.startsWith("Photo") ||
        photos.includes(p.profile) ||
        variants.includes(p.profile)) && (
        <p>
          Studio cutouts use a fixed marker and skin tone. Pick an illustrated
          hand for other tools and colors.
        </p>
      )}
      <h3>Skin tone</h3>
      <div className="tones">
        {tones.map((s, i) => (
          <button
            key={s}
            title={"Tone " + (i + 1)}
            className="skin"
            style={{ background: s, color: i < 6 ? "#223" : "white" }}
            onClick={() => change({ skin: s })}
          >
            {p.skin === s && <Check size={16} />}
          </button>
        ))}
      </div>
      <label>
        Custom skin tone
        <input
          type="color"
          value={p.skin}
          onChange={(e) => change({ skin: e.target.value })}
        />
      </label>
      {p.profile && p.profile !== "Classic" ? (
        <>
          <div className="fields">
            {field("sleeve", "Sleeve", Object.keys(cuffs), "Navy")}
            {field("nails", "Nails", Object.keys(polish), "Natural")}
          </div>
          {field(
            "accessory",
            "Wrist",
            ["None", "Band", "Watch", "Beads", "Bangles"],
            "None",
          )}
        </>
      ) : (
        <p>Choose another hand type to style the sleeve, nails and wrist.</p>
      )}
      <label>
        Preset name
        <input
          value={name}
          onChange={(e) => Name(e.target.value)}
          list="handBank"
        />
      </label>
      <datalist id="handBank">
        {Object.keys(prefs.handBank || {}).map((k) => (
          <option key={k} value={k} />
        ))}
      </datalist>
      <button
        disabled={!name.trim()}
        onClick={() => {
          const style = Object.fromEntries(
            "hand stitch gripBuild contact profile handSize skin sleeve nails accessory side hold gripAngle arrival wristMode bareWrist liftHeight nibX nibY customHand flex autoSide"
              .split(" ")
              .map((k) => [k, p[k] ?? null]),
          );
          savePrefs({ handBank: { ...prefs.handBank, [name]: style } });
        }}
      >
        Save hand preset
      </button>
      {(Object.hasOwn(prefs.handBank || {}, name) || prefs.handStyle) && (
        <button
          onClick={async () => {
            const style = Object.hasOwn(prefs.handBank || {}, name)
              ? prefs.handBank[name]
              : prefs.handStyle;
            if (style.customHand)
              registerHand(style.customHand, await loadImage(style.customHand));
            change(
              Object.fromEntries(
                Object.entries(style).map(([k, v]) => [k, v ?? undefined]),
              ),
            );
          }}
        >
          Load hand preset
        </button>
      )}
      {Object.hasOwn(prefs.handBank || {}, name) && (
        <button
          onClick={() => {
            const bank = { ...prefs.handBank };
            delete bank[name];
            savePrefs({ handBank: bank });
          }}
        >
          Delete hand preset
        </button>
      )}
      <p>Applies to all drawings in this project.</p>
    </div>
  );
}
function Preview({ asset, close, add, project }) {
  let box = ref(null);
  effect(() => {
    let r = new Stage(),
      start = performance.now(),
      frame;
    box.current.append(r.canvas);
    let { w, h } = parse(asset.svg),
      s = 920 / Math.max(w, h),
      o = create(asset.name, {
        svg: asset.svg,
        duration: asset.category === "Scenes" ? 7 : 2.5,
        w: w * s,
        h: h * s,
      });
    function loop(t) {
      r.render(
        { ...project, items: [o] },
        home,
        ((t - start) / 1000) % (o.duration + 1),
        480,
        480,
      );
      frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      r.dispose();
    };
  }, [asset, project]);
  return (
    <div className="modal">
      <div className="dialog" role="dialog" aria-modal="true" aria-label={asset.name}>
        <h2>
          {asset.name}
          <B icon={X} title="Close" onClick={close} />
        </h2>
        <div ref={box} />
        <B
          cls="primary"
          icon={Plus}
          onClick={() => {
            add(asset);
            close();
          }}
        >
          Add to canvas
        </B>
      </div>
    </div>
  );
}
function Curve({ o, patch }) {
  if (o.easing !== "Bézier") return null;
  let a = o.curve || [0.42, 0, 0.58, 1];
  return (
    <>
      <svg className="curve" viewBox="0 0 200 100">
        <path
          stroke="#60738d"
          fill="none"
          d={
            "M0 100L" +
            a[0] * 200 +
            " " +
            (100 - a[1] * 100) +
            " M200 0L" +
            a[2] * 200 +
            " " +
            (100 - a[3] * 100)
          }
        />
        <path
          fill="none"
          stroke="#68dfc1"
          strokeWidth="3"
          d={
            "M0 100C" +
            a[0] * 200 +
            " " +
            (100 - a[1] * 100) +
            " " +
            a[2] * 200 +
            " " +
            (100 - a[3] * 100) +
            " 200 0"
          }
        />
      </svg>
      <div className="fields">
        {a.map((v, i) => (
          <N
            key={i}
            label={["X1", "Y1", "X2", "Y2"][i]}
            min={0}
            max={1}
            step={0.05}
            value={v}
            set={(n) => patch({ curve: a.map((x, j) => (j === i ? n : x)) })}
          />
        ))}
      </div>
    </>
  );
}
const cuts = {
  Cut: { transition: 0, bend: 0 },
  "Gentle pan": { transition: 1.4, bend: 0, easing: "Smooth" },
  "Arc up": { transition: 1.1, bend: -23, easing: "Smooth" },
  "Arc down": { transition: 1.1, bend: 23, easing: "Smooth" },
  "Quick push": { transition: 0.4, bend: 0, easing: "Ease out" },
};
function App() {
  const [singleWordByTrack, setSingleWordByTrack] = state({});
  const [notice, setNotice] = state("");
  const [opening, setOpening] = state(false);
  const prevFocusRef = ref(null);
  const lastHistoryGroup = ref({ key: "", at: 0 });
  effect(() => {
    let timer;
    const onNotice = (e) => {
      setNotice(String(e.detail || ""));
      clearTimeout(timer);
      timer = setTimeout(() => setNotice(""), 6000);
    };
    window.addEventListener("inktrail-notice", onNotice);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("inktrail-notice", onNotice);
    };
  }, []);
  const [nodes, NodesOpen] = state(false);
  const [inline, Inline] = state(""),
    [floatPos, FloatPos] = state(null),
    floatDrag = ref(null),
    quality = ref(1);
  const [desk, DeskOpen] = state(false);
  const [room, Room] = state(false),
    [folder, Folder] = state(""),
    [filterFolder, FilterFolder] = state(""),
    [layerSearch, LayerSearch] = state("");
  const [working, Working] = state("");
  const [paths, Paths] = state(false),
    [multi, Multi] = state([]),
    [guides, Guides] = state([]),
    [sticky, Sticky] = state(true),
    [clipcam, ClipCam] = state(null),
    [batchLabel, BatchLabel] = state("");
  const [about, setAbout] = state(false),
    [info, setInfo] = state<any>(null);
  effect(() => {
    let alive = true;
    const refresh = () =>
      api
        .about()
        .then((next) => {
          if (!alive) return;
          setInfo((prev) =>
            prev &&
            prev.version === next?.version &&
            prev.ready === next?.ready &&
            prev.busy === next?.busy &&
            prev.automatic === next?.automatic &&
            prev.locked === next?.locked &&
            prev.message === next?.message
              ? prev
              : next,
          );
        })
        .catch(() => {});
    refresh();
    const interval = setInterval(refresh, about ? 500 : 10000);
    return () => {
      alive = false;
      clearInterval(interval);
    };
  }, [about]);
  const [fraction, Fraction] = state(0),
    [speech, Speech] = state("");
  const [p, P] = state(blank),
    [sel, S] = state(""),
    [view, V] = state(home),
    [mode, M] = state("Library"),
    [tool, T] = state("Select"),
    [tab, A] = state("Object"),
    [time, U] = state(null),
    [play, Y] = state(false),
    [catalog, C] = state([]),
    [prefs, F] = state({}),
    [preview, H] = state(null),
    [grid, G] = state(false),
    [hub, Hub] = state("start"),
    [library, List] = state({ recent: [], copies: [] }),
    [lesson, Lesson] = state(-1),
    [scale, Scale] = state(90),
    [hint, Hint] = state(""),
    [modal, Z] = state(false),
    [finishing, Finishing] = state(false),
    [background, Background] = state(false),
    [progress, J] = state(null),
    [inputs, Inputs] = state([]),
    [mic, SelectMic] = state(""),
    [filterMic, FilterMic] = state("System default"),
    [countIn, CountIn] = state(0),
    [waiting, Waiting] = state(""),
    [level, Level] = state(-60),
    take = ref(null),
    [recording, W] = state(false),
    [fonts, Fonts] = state([
      "Pen Sans",
      "Pen Script",
      "Arial",
      "Georgia",
      "Segoe UI",
      "Comic Sans MS",
      ...scripts,
      "Nirmala UI",
      "Verdana",
      "Times New Roman",
    ]),
    [size, BSize] = state([800, 450]),
    [box, Box] = state([]),
    [saved, Saved] = state(""),
    [pen, Pen] = state(ink),
    [thick, Thick] = state(8);
  const holder = ref(null),
    stage = ref(null),
    past = ref([]),
    future = ref([]),
    gesture = ref(null),
    cancel = ref(false),
    rec = ref(null),
    track = ref(null),
    baseline = ref(p),
    sessionKey = ref(crypto.randomUUID()),
    busy = ref(false),
    lastCopy = ref(null),
    current = ref(p),
    pendingAudio = ref(false);
  current.current = p;
  const items = p.items,
    index = items.findIndex((o) => o.id === sel),
    o = items[index],
    plan = schedule(items),
    total = Math.max(
      0,
      ...plan.map((s) => s.end),
      ...(p.captions || []).map((s) => s.end),
      ...channels(p).map((a) => (a ? a.start + a.length : 0)),
    ),
    cam = time == null ? view : directorCamera(p, time),
    cursor = time ?? plan[index]?.start ?? 0;
  const selected = items.filter(
    (a) =>
      a.id === sel || multi.includes(a.id) || (o?.group && a.group === o.group),
  );
  const layers = useMemo(() => {
    const pos = new Map(items.map((x, idx) => [x, idx]));
    return [...items].sort(
      (a, b) =>
        (b.depth ?? b.lane ?? 0) - (a.depth ?? a.lane ?? 0) ||
        pos.get(b) - pos.get(a),
    );
  }, [items]);
  const scenes = [...new Set(items.map((a) => a.scene || "Scene 1"))];
  effect(() => {
    const mode = {
      "Quick Create": "Studio",
      Whiteboard: "Library",
      Character: "Cast",
      Audio: "Audio",
    }[prefs.layout];
    if (mode) {
      M(mode);
      A(prefs.layout === "Whiteboard" ? "Hand" : "Object");
    }
  }, [prefs.layout, hub]);
  function applySelection(data) {
    change({
      items: items.map((a) => (selected.includes(a) ? { ...a, ...data } : a)),
    });
  }
  function moveLayer(a, d) {
    const reordered = layers.slice(),
      j = layers.indexOf(a);
    reordered.splice(j, 1);
    reordered.splice(Math.max(0, j + d), 0, a);
    change({
      items: items.map((x) => ({
        ...x,
        depth: items.length - reordered.indexOf(x),
      })),
    });
  }
  function sceneOrder(i, d) {
    let order = scenes.slice();
    order.splice(i, 1);
    order.splice(i + d, 0, scenes[i]);
    change({
      items: order.flatMap((n) =>
        items.filter((a) => (a.scene || "Scene 1") === n),
      ),
    });
  }
  function history(old = p, groupKey = "") {
    const now = performance.now();
    if (
      groupKey &&
      lastHistoryGroup.current.key === groupKey &&
      now - lastHistoryGroup.current.at < 1200 &&
      past.current.length > 0
    ) {
      lastHistoryGroup.current.at = now;
      future.current = [];
      return;
    }
    past.current = [...past.current.slice(-59), old];
    future.current = [];
    lastHistoryGroup.current = groupKey
      ? { key: groupKey, at: now }
      : { key: "", at: 0 };
  }
  effect(() => {
    void loadGrip(p.profile).catch(() => {});
  }, [p.profile]);
  function change(patch, remember = true, groupKey = "") {
    if (remember) history(p, groupKey);
    P({ ...p, ...patch });
  }
  function undo(reverse = false) {
    let a = reverse ? future : past,
      b = reverse ? past : future;
    if (a.current.length) {
      b.current.push(p);
      P(a.current.pop());
      lastHistoryGroup.current = { key: "", at: 0 };
      edit();
    }
  }
  function edit() {
    Y(false);
    U(null);
  }
  function patch(data, remember = true, groupKey = "") {
    if (!o) return;
    edit();
    change(
      { items: items.map((v) => (v === o ? { ...v, ...data } : v)) },
      remember,
      groupKey,
    );
  }
  const selRef = ref(sel);
  const multiRef = ref(multi);
  selRef.current = sel;
  multiRef.current = multi;
  const playRestartRef = ref(null);
  const scrollTimerRef = ref(null);
  const recCleanupRef = ref(null);
  const closeHandlerRef = ref(null);
  const keyHandlerRef = ref(null);
  const prevBoxRef = ref([]);
  function choose(item, extend = false) {
    Inline("");
    if (
      extend &&
      (item.id === selRef.current || multiRef.current.includes(item.id))
    ) {
      const others = [...new Set([selRef.current, ...multiRef.current])].filter(
        (id) => id && id !== item.id,
      );
      if (others.length) {
        S(others[0]);
        Multi(others.slice(1));
        edit();
        A("Object");
        T("Select");
        return;
      }
    }
    Multi(
      extend
        ? [
            ...new Set(
              [...multiRef.current, selRef.current].filter(
                (i) => i && i !== item.id,
              ),
            ),
          ]
        : [],
    );
    edit();
    S(item.id);
    A("Object");
    T("Select");
  }
  function staggerPos(baseX, baseY, list, zoom) {
    let x = baseX,
      y = baseY;
    const step = 2800 / Math.max(1, zoom);
    const tol = 1500 / Math.max(1, zoom);
    for (let i = 0; i < 8; i++) {
      if (!list.some((v) => Math.hypot(v.x - x, v.y - y) < tol)) break;
      x += step;
      y += step;
    }
    return [x, y];
  }
  function add(item, baseBoard = null) {
    const board = baseBoard || current.current;
    const list = board.items;
    const active = list.find((a) => a.id === selRef.current);
    if (active?.scene && !item.scene) item.scene = active.scene;
    const next = list.slice();
    const at = item.scene
      ? list.findLastIndex((a) => a.scene === item.scene)
      : -1;
    next.splice(at >= 0 ? at + 1 : next.length, 0, item);
    history(board);
    P({ ...board, items: next });
    choose(item);
  }
  function remove() {
    if (o) {
      change({ items: items.filter((v) => !selected.includes(v) || v.locked) });
      Multi([]);
      S("");
      edit();
    }
  }
  function savePrefs(data) {
    let next = { ...prefs, ...data };
    F(next);
    api.prefs(next);
  }
  function insert(asset, xy = null) {
    const [ix, iy] = xy
      ? xy
      : staggerPos(view.x, view.y, current.current.items, view.zoom);
    let { w, h } = parse(asset.svg),
      k =
        (["Scenes", "Traced drawings"].includes(asset.category)
          ? 105000
          : asset.category?.startsWith("Character")
            ? 52000
            : 32000) /
        view.zoom /
        Math.max(w, h);
    add(
      create(
        asset.name,
        {
          svg: asset.svg,
          credit: asset.source,
          duration:
            asset.category === "Scenes"
              ? 7
              : asset.style === "Sketch"
                ? 2.5
                : 2,
          x: ix,
          y: iy,
          w: w * k,
          h: h * k,
        },
        view,
      ),
    );
    savePrefs({
      recent: [
        asset.id,
        ...(prefs.recent || []).filter((i) => i !== asset.id),
      ].slice(0, 60),
    });
  }
  function textData(t, font, h) {
    let data = label(t, font);
    return {
      name: t.slice(0, 30) || "Text",
      text: t,
      font,
      svg: data.svg,
      w: data.ratio * h,
      h,
    };
  }
  effect(() => {
    let alive = true;
    api
      .catalog()
      .then((c) => {
        if (!alive) return;
        C(c.rows);
        F(c.prefs);
        if (c.startup) void open("startup").catch(describe);
      })
      .catch(() => {});
    window
      .queryLocalFonts?.()
      .then((fs) => {
        if (alive)
          Fonts((prev) => [...new Set([...prev, ...fs.map((f) => f.family)])]);
      })
      .catch(() => {});
    const r = (stage.current = new Stage());
    const stopMonitor = monitor(r);
    holder.current.append(r.canvas);
    let resize = new ResizeObserver(([e]) =>
      BSize([e.contentRect.width, e.contentRect.height]),
    );
    resize.observe(holder.current);
    return () => {
      alive = false;
      clearTimeout(playRestartRef.current);
      clearTimeout(scrollTimerRef.current);
      recCleanupRef.current?.();
      stopMonitor();
      resize.disconnect();
      r.dispose();
    };
  }, []);
  effect(() => {
    if (!hub) return;
    let alive = true;
    api
      .projects()
      .then((rows) => {
        if (alive) List(rows);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [hub]);
  async function snapshot(board) {
    if (lastCopy.current === board) return;
    await api.snapshot(pack(board), sessionKey.current, board.name);
    if (current.current === board) lastCopy.current = board;
  }
  effect(() => {
    if (p === baseline.current || p === lastCopy.current) return;
    Saved("Editing…");
    const timer = setTimeout(async () => {
      try {
        await snapshot(p);
        if (current.current === p && p !== baseline.current)
          Saved("Recovery saved");
      } catch {
        Saved("Recovery failed · Save now");
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [p]);
  async function save() {
    const preview = document.createElement("canvas");
    preview.width = 180;
    preview.height = Math.round((180 * p.height) / p.width);
    if (stage.current?.canvas.width > 0 && stage.current.canvas.height > 0)
      preview
        .getContext("2d")
        .drawImage(stage.current.canvas, 0, 0, preview.width, preview.height);
    if (
      !(await api.save(
        pack(p),
        p.name || "Untitled",
        preview.toDataURL("image/jpeg", 0.77),
      ))
    )
      return false;
    baseline.current = p;
    if (current.current === p) Saved("Project saved");
    if (lesson === 3) Lesson(4);
    return true;
  }
  async function allow() {
    if (recording || pendingAudio.current || progress !== null || speech) {
      notify("Finish recording, captioning or exporting first.");
      return false;
    }
    if (p === baseline.current) return true;
    const answer = await api.confirmChange(p.name || "Untitled");
    if (answer === 0) return await save();
    if (answer !== 1) return false;
    await snapshot(p);
    return true;
  }
  async function guard(fn) {
    if (busy.current) return;
    busy.current = true;
    try {
      if ((await allow()) && current.current === p) await fn();
    } finally {
      busy.current = false;
    }
  }
  closeHandlerRef.current = () => void guard(() => api.closeEditor());
  useLayoutEffect(() => api.onClose(() => closeHandlerRef.current?.()), []);
  effect(() => {
    api.editorReady();
  }, []);
  function replace(
    next,
    tour = false,
    unsaved = false,
    alreadySavedCopy = false,
  ) {
    const activeAudio = new Set();
    for (const ch of channels(next)) if (ch?.src) activeAudio.add(ch.src);
    pruneAudio(activeAudio);
    const activeVideos = new Set();
    const activeImages = new Set();
    const activeHands = new Set();
    if (next.customHand) activeHands.add(next.customHand);
    for (const it of next.items || []) {
      if (it.video) activeVideos.add(it.id);
      if (it.image) activeImages.add(it.image);
      if (it.penStyle?.customHand) activeHands.add(it.penStyle.customHand);
    }
    releaseVideos(activeVideos);
    pruneImages(activeImages);
    pruneHands(activeHands);
    baseline.current = unsaved ? null : next;
    FilterFolder("");
    Folder("");
    Range("Entire board");
    sessionKey.current = crypto.randomUUID();
    lastCopy.current = alreadySavedCopy ? next : null;
    lastHistoryGroup.current = { key: "", at: 0 };
    Multi([]);
    Paths(false);
    Guides([]);
    past.current = [];
    future.current = [];
    P(next);
    Saved(unsaved ? "Unsaved · Save as" : "");
    edit();
    S(next.items[0]?.id || "");
    V(next.items[0]?.cam || home);
    T("Select");
    A("Object");
    M("Library");
    Hub("");
    Lesson(tour ? 0 : -1);
    Hint("");
    Scale(90);
    if (track.current) track.current.scrollLeft = 0;
  }
  function fresh(tour = false) {
    return guard(() => replace(blank(), tour));
  }
  function open(kind = "", id = "", omega = false) {
    return guard(async () => {
      setOpening(true);
      try {
        let data = await api.open(kind, id);
        if (!data) return;
        const next = await loadBoard(data, omega);
        if (current.current === p)
          replace(next, false, kind === "copy" || omega, kind === "copy");
      } finally {
        setOpening(false);
      }
    });
  }
  useLayoutEffect(() => {
    if (!stage.current || (progress !== null && !background)) return;
    const [w, h] = size,
      k = Math.min(
        play
          ? { Quarter: 0.25, Half: 0.5, Full: 1 }[prefs.resolution] ||
              quality.current
          : 2,
        2400 / w,
      );
    const renderStart = performance.now();
    let active = true;
    if (items.some((o) => o.video) && !play)
      syncVideos(items, time, true).then(() => {
        if (active)
          stage.current.render(
            p,
            cam,
            time,
            Math.max(2, Math.round(w * k)),
            Math.max(2, Math.round(h * k)),
          );
      });
    else if (play) syncVideos(items, time);
    stage.current.render(
      p,
      cam,
      time,
      Math.max(2, Math.round(w * k)),
      Math.max(2, Math.round(h * k)),
    );
    if (play) {
      const dt = performance.now() - renderStart;
      quality.current = clamp(
        quality.current + (dt > 34 ? -0.1 : dt < 14 ? 0.025 : 0),
        0.4,
        1,
      );
    } else quality.current = 1;
    if ((o && time == null) || prevBoxRef.current.length) {
      const nextBox =
        o && time == null
          ? stage.current.bounds(o).map(([x, y]) => [x * w, y * h])
          : [];
      const prev = prevBoxRef.current;
      const same =
        prev.length === nextBox.length &&
        prev.every(
          (pt, idx) =>
            Math.abs(pt[0] - nextBox[idx][0]) < 0.01 &&
            Math.abs(pt[1] - nextBox[idx][1]) < 0.01,
        );
      if (!same) {
        prevBoxRef.current = nextBox;
        Box(nextBox);
      }
    }
    return () => {
      active = false;
    };
  }, [p, view, time, size, sel, background ? null : progress, play]);
  function toggle() {
    if (play) {
      Y(false);
      return;
    }
    if (!total) return;
    audio.resume();
    U(
      time == null
        ? cursor < total
          ? cursor
          : 0
        : time >= total
          ? 0
          : time,
    );
    Y(true);
  }
  effect(() => {
    if (!play) return;
    let frame,
      start = performance.now(),
      stop = mix(audio, p, time || 0);
    function loop(t) {
      let f = (time || 0) + (t - start) / 1000;
      U(Math.min(total, f));
      if (f >= total) Y(false);
      else frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      stop();
    };
  }, [play, p]);
  function seek(t) {
    Y(false);
    U(clamp(t, 0, total));
  }
  const hasModal = !!(hub || about || paths || room || modal || preview);
  effect(() => {
    if (hasModal) {
      prevFocusRef.current = document.activeElement;
      const timer = requestAnimationFrame(() => {
        const dialog = document.querySelector(".modal [role='dialog']");
        if (dialog && !dialog.contains(document.activeElement)) {
          const first = dialog.querySelector(
            "button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])",
          );
          (first || dialog).focus?.();
        }
      });
      return () => cancelAnimationFrame(timer);
    } else if (prevFocusRef.current?.isConnected) {
      prevFocusRef.current.focus?.();
      prevFocusRef.current = null;
    }
  }, [hasModal]);
  effect(() => {
    const onResize = () =>
      FloatPos((pos) =>
        pos
          ? [
              clamp(pos[0], 0, Math.max(0, innerWidth - 260)),
              clamp(pos[1], 0, Math.max(0, innerHeight - 160)),
            ]
          : pos,
      );
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  effect(() => {
    function key(e) {
      if (e.key === "Tab" && hasModal) {
        const dialog = document.querySelector(".modal [role='dialog']");
        if (dialog) {
          const focusables = [
            ...dialog.querySelectorAll(
              "button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex='-1'])",
            ),
          ].filter((el) => el.offsetParent !== null);
          if (focusables.length) {
            const first = focusables[0],
              last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }
        }
        return;
      }
      if (hub) {
        if (e.key === "Escape") Hub("");
        return;
      }
      if (about) {
        if (e.key === "Escape") setAbout(false);
        return;
      }
      if (paths) {
        if (e.key === "Escape") Paths(false);
        return;
      }
      if (room) {
        if (e.key === "Escape") Room(false);
        return;
      }
      if (preview) {
        if (e.key === "Escape") H(null);
        return;
      }
      if (modal) {
        if (e.key === "Escape" && progress === null) Z(false);
        return;
      }
      if (e.key === "Escape" && prefs.layout === "Canvas only")
        savePrefs({ layout: "Studio" });
      if (e.key === "F11") {
        e.preventDefault();
        api.fullscreen();
        return;
      }
      const k = e.key.toLowerCase();
      if (
        e.ctrlKey &&
        k === (prefs.command || "k").toLowerCase() &&
        !modal &&
        (progress === null || background)
      ) {
        e.preventDefault();
        Room(true);
        return;
      }
      if (progress !== null && !background) return;
      if (e.ctrlKey && k === "s") {
        e.preventDefault();
        save();
        return;
      }
      if (isTextEntry(e.target)) return;
      if (e.altKey && /^[1-9]$/.test(e.key)) {
        const panel = [
          "Library",
          "Cast",
          "Audio",
          "Studio",
          "Trace",
          "Camera",
        ].find((name, i) => (prefs.keys?.[name] ?? i + 1) === +e.key);
        if (
          panel &&
          !(
            prefs.mode === "Simple" &&
            ["Trace", "Cast", "Studio", "Pencil"].includes(panel)
          )
        ) {
          e.preventDefault();
          panel === "Camera" ? A(panel) : M(panel);
        }
        return;
      }
      if (e.ctrlKey && (k === "z" || k === "y")) {
        e.preventDefault();
        undo(k === "y" || (k === "z" && e.shiftKey));
        return;
      }
      if (e.ctrlKey && k === "d" && o) {
        e.preventDefault();
        duplicate();
        return;
      }
      if (e.ctrlKey && k === "g") {
        e.preventDefault();
        if (e.shiftKey) {
          if (o?.group) {
            applySelection({ group: null });
            Multi([]);
          }
        } else if (selected.length >= 2) {
          applySelection({ group: uid() });
        }
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        remove();
        return;
      }
      if (e.code === "Space") {
        if (
          e.target?.closest?.(
            "button, summary, a, [role='button'], input, select, textarea",
          )
        )
          return;
        e.preventDefault();
        toggle();
        return;
      }
      if (e.key === "Escape") {
        edit();
        T("Select");
      }
    }
    keyHandlerRef.current = key;
  });
  effect(() => {
    const onKey = (e) => keyHandlerRef.current?.(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  async function duplicate() {
    if (!selected.length) return;
    const base = current.current;
    const groupMap = new Map();
    const copies = selected.map((item) => {
      let group = item.group || null;
      if (group) {
        if (!groupMap.has(group)) groupMap.set(group, uid());
        group = groupMap.get(group);
      }
      return {
        ...structuredClone(item),
        id: uid(),
        group,
        x: item.x + 45,
        y: item.y + 45,
      };
    });
    for (const copy of copies) {
      if (copy.video) await loadVideo(copy);
    }
    history(base);
    P({ ...base, items: [...base.items, ...copies] });
    S(copies[0].id);
    Multi(copies.slice(1).map((c) => c.id));
    edit();
    A("Object");
    T("Select");
  }
  function updateCam(data) {
    edit();
    V({ ...cam, ...data });
  }
  function fit(objects) {
    if (!objects.length) return V(home);
    let l = Infinity,
      t = Infinity,
      r = -Infinity,
      b = -Infinity;
    for (let a of objects) {
      let rad = (a.angle * Math.PI) / 180,
        w = Math.abs(Math.cos(rad) * a.w) + Math.abs(Math.sin(rad) * a.h),
        h = Math.abs(Math.cos(rad) * a.h) + Math.abs(Math.sin(rad) * a.w);
      l = Math.min(l, a.x - w / 2);
      r = Math.max(r, a.x + w / 2);
      t = Math.min(t, a.y - h / 2);
      b = Math.max(b, a.y + h / 2);
    }
    edit();
    V({
      ...home,
      x: (l + r) / 2,
      y: (t + b) / 2,
      zoom: clamp(
        87000 / Math.max(b - t, ((r - l) * p.height) / p.width),
        1,
        3000,
      ),
    });
  }
  function point(e) {
    let r = holder.current.getBoundingClientRect();
    return stage.current.world(
      (e.clientX - r.x) / r.width,
      (e.clientY - r.y) / r.height,
    );
  }
  function down(e) {
    if (e.button === 2) return;
    if (time != null) {
      edit();
      V(cam);
      return;
    }
    let [x, y] = point(e),
      hit = layers.find((v) => {
        if (v.locked || v.invisible) return false;
        let a = (v.angle * Math.PI) / 180,
          dx = x - v.x,
          dy = y - v.y;
        return (
          Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) < v.w / 2 &&
          Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) < v.h / 2
        );
      });
    let kind =
      e.target.dataset.action ||
      (tool === "Pencil"
        ? "draw"
        : tool === "Pan" || e.button === 1
          ? "pan"
          : hit
            ? "move"
            : "pan");
    if (kind === "move") {
      if (e.shiftKey || e.ctrlKey) {
        choose(hit, true);
        return;
      }
      if (!selected.includes(hit)) choose(hit);
    }
    if ((kind === "size" || kind === "rotate") && o?.locked) return;
    if (!hit && tool === "Select" && kind === "pan") {
      S("");
      Multi([]);
    }
    gesture.current = {
      kind,
      x,
      y,
      obj: kind === "move" ? hit : o,
      targets:
        hit && selected.includes(hit)
          ? selected
          : items.filter(
              (v) => v === hit || (hit?.group && v.group === hit.group),
            ),
      points: [[x, y]],
      penData: e.pointerType === "pen" ? [e.pressure] : null,
      old: p,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e) {
    let g = gesture.current;
    if (!g) return;
    let [x, y] = point(e),
      dx = x - g.x,
      dy = y - g.y,
      a = g.obj;
    if (g.kind === "pan") {
      V({ ...view, x: view.x - dx, y: view.y - dy });
      return;
    }
    if (g.kind === "draw") {
      g.points.push([x, y]);
      g.penData?.push(e.pressure);
      let ctx = stage.current.canvas.getContext("2d");
      let [[u, v], [r, s]] = g.points
        .slice(-2)
        .map(([x, y]) => stage.current.project(x, y));
      ctx.lineWidth = (((thick * ctx.canvas.height) / 1080) * view.zoom) / 100;
      ctx.lineCap = "round";
      ctx.strokeStyle = pen;
      ctx.beginPath();
      ctx.moveTo(u * ctx.canvas.width, v * ctx.canvas.height);
      ctx.lineTo(r * ctx.canvas.width, s * ctx.canvas.height);
      ctx.stroke();
      return;
    }
    if (!g.started) {
      history(g.old);
      g.started = true;
    }
    if (g.kind === "move") {
      const lines = [];
      function alignTo(axis, value) {
        const others = g.old.items.filter(
          (b) => !g.targets.includes(b) && !b.invisible,
        );
        const targets = [view[axis], ...others.map((b) => b[axis])];
        const best = targets.sort(
          (x, y) => Math.abs(value - x) - Math.abs(value - y),
        )[0];
        if (sticky && !e.altKey && Math.abs(value - best) < 800 / view.zoom) {
          const line =
            axis === "x"
              ? [
                  [best, view.y - 2e5 / view.zoom],
                  [best, view.y + 2e5 / view.zoom],
                ]
              : [
                  [view.x - 3e5 / view.zoom, best],
                  [view.x + 3e5 / view.zoom, best],
                ];
          lines.push(
            line
              .map(([x, y]) => stage.current.project(x, y))
              .map(([x, y]) => [x * size[0], y * size[1]]),
          );
          return best;
        }
        return grid ? Math.round(value / 40) * 40 : value;
      }
      const mx = alignTo("x", a.x + dx) - a.x,
        my = alignTo("y", a.y + dy) - a.y;
      Guides(lines);
      change(
        {
          items: g.old.items.map((v) =>
            g.targets.includes(v) && !v.locked
              ? { ...v, x: v.x + mx, y: v.y + my }
              : v,
          ),
        },
        false,
      );
      return;
    }
    const baseDist = Math.hypot(g.x - a.x, g.y - a.y);
    if (g.kind === "size" && baseDist < 1e-6) return;
    let k = Math.max(0.02, baseDist < 1e-6 ? 1 : Math.hypot(x - a.x, y - a.y) / baseDist),
      snap = (n) => (grid ? Math.round(n / 40) * 40 : n);
    patch(
      g.kind === "size"
        ? { w: a.w * k, h: a.h * k }
        : g.kind === "rotate"
          ? {
              angle:
                a.angle +
                ((Math.atan2(y - a.y, x - a.x) -
                  Math.atan2(g.y - a.y, g.x - a.x)) *
                  180) /
                  Math.PI,
            }
          : { x: snap(a.x + dx), y: snap(a.y + dy) },
      false,
    );
  }
  function up() {
    let g = gesture.current;
    gesture.current = null;
    Guides([]);
    if (g?.kind !== "draw" || g.points.length < 2) return;
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const [px, py] of g.points) {
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    let l = minX - thick,
      t = minY - thick,
      w = maxX - l + thick,
      h = maxY - t + thick;
    add(
      create(
        "Drawing",
        {
          penData: g.penData,
          x: l + w / 2,
          y: t + h / 2,
          w,
          h,
          svg:
            '<svg viewBox="0 0 ' +
            w +
            " " +
            h +
            '"><path stroke="' +
            pen +
            '" fill="none" stroke-width="' +
            thick +
            '" d="M' +
            smoothLine(g.points.map(([x, y]) => [x - l, y - t])) +
            '"/></svg>',
        },
        view,
      ),
    );
    T("Pencil");
  }
  async function importAudio(blob, slot, start = 0, roleOverride = "") {
    let src = await read(blob),
      data = await decode(src);
    history(current.current);
    const old = current.current;
    let t = {
      src,
      id: uid(),
      role:
        roleOverride ||
        (slot === "voice" ? "Voice" : slot === "music" ? "Music" : "Effects"),
      name: blob.name || "Recording",
      trim: 0,
      start,
      length: data.duration,
      volume: 1,
      fade: 0,
    };
    if (slot !== "extra" && !old[slot]) P({ ...old, [slot]: t });
    else P({ ...old, sounds: [...(old.sounds || []), t] });
  }
  function updateTrack(slot, value, groupKey = "") {
    if (["voice", "music"].includes(slot))
      change({ [slot]: value }, true, groupKey);
    else
      change(
        {
          sounds: p.sounds
            .map((x) => (x.id === slot ? value : x))
            .filter(Boolean),
        },
        true,
        groupKey,
      );
  }
  effect(() => {
    const devices = navigator.mediaDevices;
    let active = true;
    async function refresh() {
      try {
        const list = (await devices.enumerateDevices()).filter(
          (v) =>
            v.kind === "audioinput" && v.deviceId && v.deviceId !== "default",
        );
        if (active) {
          Inputs(list);
          SelectMic((id) => (list.some((v) => v.deviceId === id) ? id : ""));
        }
      } catch {}
    }
    refresh();
    devices?.addEventListener("devicechange", refresh);
    return () => {
      active = false;
      devices?.removeEventListener("devicechange", refresh);
    };
  }, [recording]);
  async function record() {
    if (rec.current) {
      rec.current.stop();
      pendingAudio.current = true;
      rec.current = null;
      W(false);
      Y(false);
      return;
    }
    if (take.current) {
      take.current.cancelled = true;
      take.current.stream?.getTracks().forEach((t) => t.stop());
      take.current = null;
      Waiting("");
      pendingAudio.current = false;
      return;
    }
    if (pendingAudio.current) return;
    const token = { cancelled: false, stream: null };
    take.current = token;
    pendingAudio.current = true;
    Waiting("Opening microphone");
    let timer, source;
    const cleanup = () => {
      clearInterval(timer);
      source?.disconnect();
      token.stream?.getTracks().forEach((t) => t.stop());
      Level(-60);
      if (recCleanupRef.current === stopActive) recCleanupRef.current = null;
    };
    const stopActive = () => {
      token.cancelled = true;
      try {
        if (rec.current && rec.current.state !== "inactive") rec.current.stop();
      } catch {}
      rec.current = null;
      cleanup();
    };
    recCleanupRef.current = stopActive;
    try {
      await audio.resume();
      if (token.cancelled) return;
      token.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          ...(mic ? { deviceId: { exact: mic } } : {}),
          ...(filterMic === "System default"
            ? {}
            : {
                noiseSuppression: filterMic === "Speech",
                echoCancellation: filterMic === "Speech",
                autoGainControl: false,
              }),
        },
      });
      if (token.cancelled) {
        token.stream.getTracks().forEach((t) => t.stop());
        return;
      }
      source = audio.createMediaStreamSource(token.stream);
      const meter = audio.createAnalyser();
      meter.fftSize = 2048;
      source.connect(meter);
      const samples = new Float32Array(meter.fftSize);
      timer = setInterval(() => {
        meter.getFloatTimeDomainData(samples);
        let peak = 0.001;
        for (const v of samples) peak = Math.max(peak, Math.abs(v));
        Level(Math.round(20 * Math.log10(peak)));
      }, 100);
      for (let n = countIn; n > 0; n--) {
        Waiting("Recording in " + n);
        await new Promise((done) => setTimeout(done, 1000));
        if (token.cancelled) {
          cleanup();
          return;
        }
      }
      const r = new MediaRecorder(token.stream),
        chunks = [],
        start = time ?? 0;
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onerror = () => {
        cleanup();
        W(false);
        rec.current = null;
        pendingAudio.current = false;
      };
      r.onstop = () => {
        cleanup();
        W(false);
        rec.current = null;
        pendingAudio.current = true;
        importAudio(
          new Blob(chunks, { type: r.mimeType }),
          "voice",
          start,
        ).finally(() => (pendingAudio.current = false));
      };
      r.start();
      rec.current = r;
      W(true);
    } catch (err) {
      cleanup();
      if (!token.cancelled) describe(err);
    } finally {
      if (take.current === token) {
        take.current = null;
        Waiting("");
        pendingAudio.current = false;
      }
    }
  }
  async function batch(files, ack = null, parallel = false) {
    if (!files.length || !(await api.batch(true))) return;
    cancel.current = false;
    J(0);
    try {
      for (let i = 0; i < files.length && !cancel.current; i++) {
        BatchLabel(i + 1 + " / " + files.length + " · " + files[i].name);
        const bytes = new Uint8Array(await files[i].arrayBuffer());
        const next = await loadBoard(bytes, false, parallel);
        if (cancel.current) break;

        if (
          !(await render(
            false,
            next,
            true,
            ack ? files[i].id : null,
            parallel,
            bytes,
          ))
        ) {
          cancel.current = true;
          break;
        }
        if (ack) await ack(files[i]);
      }
      Saved(cancel.current ? "Batch cancelled" : "Batch complete");
      Z(false);
    } finally {
      await api.batch(false);
      BatchLabel("");
      Finishing(false);
      J(null);
      Background(false);
      SetPaused(false);
      pauseRef.current = false;
      if (!parallel) await syncVideos(current.current.items, time, true);
    }
  }
  const [format, Format] = state("MP4"),
    [range, Range] = state("Entire board"),
    [alpha, Alpha] = state(false),
    [eta, Eta] = state(""),
    [paused, SetPaused] = state(false),
    pauseRef = ref(false),
    [probe, Probe] = state("");
  effect(
    () =>
      api.onProgress((value, note) => {
        J(value);
        Eta(note);
      }),
    [],
  );
  function cancelExport() {
    cancel.current = true;
    if (background) api.control("cancel");
  }
  function hold(v) {
    if (background) api.control(v ? "pause" : "resume");
    pauseRef.current = v;
    SetPaused(v);
  }
  function interval() {
    const picks = plan.filter((s, i) =>
      range === "Selected clips"
        ? selected.includes(items[i])
        : (items[i].scene || "Scene 1") === o?.scene ||
          (!o?.scene && (items[i].scene || "Scene 1") === "Scene 1"),
    );
    return range === "Entire board" || !picks.length
      ? [0, total]
      : [
          Math.min(...picks.map((s) => s.start)),
          Math.max(...picks.map((s) => s.end)),
        ];
  }
  async function printShots(powerpoint = false) {
    hold(false);
    cancel.current = false;
    J(0);
    Y(false);
    Eta("Preparing storyboard");
    const k = Math.min(1344 / p.width, 832 / p.height);
    try {
      const bytes = await (
        powerpoint === "otio"
          ? (p, plan, frame) =>
              editorial(p, plan, frame, total, () => wav(p, total))
          : powerpoint === "html"
            ? webBook
            : powerpoint
              ? slides
              : storyboardPDF
      )(
        p,
        plan,
        async (t, i, count) => {
          while (pauseRef.current && !cancel.current)
            await new Promise((r) => setTimeout(r, 100));
          if (cancel.current) return null;
          await syncVideos(items, t, true);
          J((i + 1) / count);
          return stage.current.render(
            p,
            directorCamera(p, t),
            t,
            Math.round(p.width * k),
            Math.round(p.height * k),
          );
        },
        timecode,
      );
      if (
        bytes &&
        !cancel.current &&
        (await api.writeAsset(
          powerpoint === "otio" ? p.name + " editorial" : p.name,
          powerpoint === "otio"
            ? "zip"
            : powerpoint === "html"
              ? "html"
              : powerpoint
                ? "pptx"
                : "pdf",
          bytes,
        ))
      ) {
        Saved("Storyboard saved");
        Z(false);
      }
    } catch (e) {
      notify(e);
    } finally {
      J(null);
    }
  }
  async function render(
    omega = false,
    p = current.current,
    batching = false,
    jobID = null,
    parallel = false,
    snapshotBytes = null,
  ) {
    const items = p.items,
      total = Math.max(
        0,
        ...schedule(items).map((s) => s.end),
        ...(p.captions || []).map((c) => c.end),
        ...channels(p).map((a) => a.start + a.length),
      );
    if (!total) return;
    const type = omega || batching ? "MP4" : format;
    const [from, until] = omega || batching ? [0, total] : interval();
    Finishing(false);
    hold(false);
    Eta("Preparing…");
    J(0);
    cancel.current = false;
    Y(false);
    let started = false;
    try {
      let spec = omega ? await omegaPack(p, total, () => cancel.current) : null;
      let track =
        omega || ["GIF", "PNG"].includes(type) ? null : await wav(p, total);
      if (
        cancel.current ||
        !(started = await api.begin(
          p.name,
          p.fps,
          track,
          spec,
          batching,
          ["AV1", "HEVC"].includes(type)
            ? p.modernGpu
              ? "Auto"
              : false
            : p.gpu
              ? p.encoder || "Auto"
              : false,
          p.width,
          p.height,
          type,
          from,
        ))
      )
        return;
      const frames = Math.ceil((until - from) * p.fps);
      const board =
        alpha && ["PNG", "WebM", "ProRes"].includes(type)
          ? { ...p, transparent: true }
          : p;
      if (parallel && !omega && !cancel.current) {
        const startPaused = pauseRef.current;
        Background(true);
        Z(false);
        const task = api.renderBackground({
          bytes: snapshotBytes || pack(board),
          jobID,
          cacheMB: prefs.cacheMB ?? 1024,
          from,
          frames,
          started,
        });
        if (startPaused) api.control("pause");
        await task;
      } else if (!cancel.current) {
        await drawFrames(
          board,
          from,
          frames,
          started,
          stage.current,
          jobID,
          prefs.cacheMB ?? 1024,
          cancel,
          pauseRef,
          J,
          Eta,
        );
      }
      Finishing(true);
      Eta(cancel.current ? "Cancelling…" : "Finalizing file…");
      await api.finish(cancel.current);
      started = false;
      if (parallel && !batching && cancel.current) {
        Saved("Export cancelled");
        Z(false);
      }
      if (!cancel.current && !batching) {
        Saved(omega ? "Omega project saved" : type + " saved");
        Z(false);
      }
      return !cancel.current;
    } finally {
      try {
        if (started) await api.finish(true);
      } finally {
        if (!batching) {
          J(null);
          Finishing(false);
          Background(false);
          SetPaused(false);
          pauseRef.current = false;
        }
      }
    }
  }
  const num = (key, title, min, max, step = 1) => (
    <N
      label={title}
      value={o[key]}
      set={(v) => patch({ [key]: v })}
      {...{ min, max, step }}
    />
  );
  const cameraNumber = (key, title, min, max) => (
    <N
      label={title}
      value={cam[key]}
      set={(v) => updateCam({ [key]: v })}
      {...{ min, max }}
    />
  );
  const [keyPos, KeyPos] = state(50);
  function align(axis, edge) {
    let half =
      axis === "x"
        ? (((540 * 100) / view.zoom) * p.width) / p.height
        : (540 * 100) / view.zoom;
    patch({
      [axis]: view[axis] + edge * (half - (axis === "x" ? o.w : o.h) / 2),
    });
  }
  function keyframe() {
    let f = keyPos / 100;
    V(cam);
    patch({
      keys: [
        ...o.keys.filter((k) => Math.abs(k.f - f) > 0.0001),
        { f, cam: { ...cam } },
      ].sort((a, b) => a.f - b.f),
    });
  }
  const shape = (name, d) =>
    insert({
      name,
      id: uid(),
      svg:
        '<svg viewBox="0 0 200 200"><path d="' +
        d +
        '" fill="none" stroke="' +
        ink +
        '" stroke-width="6"/></svg>',
    });
  return (
    <main
      data-mode={prefs.mode || "Studio"}
      data-size={prefs.uiSize}
      data-theme={prefs.theme}
      data-layout={prefs.layout}
      style={{
        "--tracksHeight": prefs.timelineHeight
          ? prefs.timelineHeight + "vh"
          : undefined,
        "--library": (prefs.Library || 275) + "px",
        "--inspector": (prefs.Inspector || 264) + "px",
      }}
    >
      {desk && !hub && !modal && (
        <Desk
          playing={play}
          {...{ o, p, index, plan, cursor, change, patch, seek, view, stage }}
          V={(v) => {
            edit();
            V(v);
          }}
          close={() => DeskOpen(false)}
        />
      )}
      {room && (
        <ControlRoom
          {...{ prefs, savePrefs, fonts, p }}
          close={() => Room(false)}
          actions={{
            "Program monitor": () => api.monitor(),
            "Production desk": () => DeskOpen(true),
            "Project home": () => Hub("start"),
            "Full screen": () => api.fullscreen(),
            "Canvas only": () => savePrefs({ layout: "Canvas only" }),
            "Save project": save,
            "Export video": () => Z(true),
            "Guided tour": () => fresh(true),
            ...Object.fromEntries(
              [
                "Library",
                "Cast",
                "Studio",
                "Audio",
                "Trace",
                "Scenes",
                "Shapes",
              ].map((k) => [k, () => M(k)]),
            ),
          }}
        />
      )}
      <header inert={hasModal}>
        <button
          className="brand"
          title="About InkTrail and updates"
          onClick={() => setAbout(true)}
        >
          <img src="./mark.svg" width="35" alt="" />
          InkTrail <small>{info?.ready ? "Update" : "About"}</small>
        </button>
        <B
          icon={PanelsTopLeft}
          title="Workspace and handbook"
          onClick={() => Room(true)}
        />
        <B
          icon={House}
          title="Project home"
          onClick={() => {
            edit();
            Hub("start");
          }}
        />
        <B icon={FilePlus2} title="New board" onClick={() => fresh()}>
          New
        </B>
        <B icon={FolderOpen} title="Open project" onClick={() => open()} />
        <B
          title="Import Omega Motion timeline"
          onClick={() => open("", "", true)}
        >
          Import Motion
        </B>
        <B icon={Save} title="Save as (Ctrl+S)" onClick={save} />
        <B
          icon={History}
          title="Recovery history"
          onClick={() => {
            edit();
            Hub("history");
          }}
        />
        <em />
        <B
          icon={Undo2}
          title="Undo"
          disabled={!past.current.length}
          onClick={() => undo()}
        />
        <B
          icon={Redo2}
          title="Redo"
          disabled={!future.current.length}
          onClick={() => undo(true)}
        />
        <input
          className="project"
          value={p.name}
          onChange={(e) =>
            change({ name: e.target.value }, true, "project-name")
          }
        />
        {background && (
          <button className="runningExport" onClick={() => Z(true)} title={eta}>
            {finishing ? "Finishing" : paused ? "Paused" : "Rendering"} ·{" "}
            {Math.round(progress * 100)}%
          </button>
        )}
        {(!background || saved) && <small>{saved}</small>}
        <B
          icon={Play}
          title="Preview from start"
          onClick={() => {
            audio.resume();
            if (play) {
              Y(false);
              clearTimeout(playRestartRef.current);
              playRestartRef.current = setTimeout(() => Y(true), 50);
            }
            U(0);
            if (!play) Y(true);
          }}
          disabled={!total}
        >
          Preview
        </B>
        <B
          icon={Download}
          cls="primary"
          onClick={() => {
            Y(false);
            Z(true);
          }}
        >
          Export
        </B>
      </header>
      <section inert={hasModal}>
        <nav>
          <select
            className="studioMode"
            aria-label="Editing mode"
            title="Editing mode"
            value={prefs.mode || "Studio"}
            onChange={(e) => {
              const mode = e.target.value;
              savePrefs({
                mode,
                layout:
                  prefs.layout === "Canvas only"
                    ? "Studio"
                    : prefs.layout || "Studio",
                uiSize: mode === "Professional" ? "Compact" : "Standard",
                floatInspector: false,
              });
              if (mode === "Simple") {
                M("Library");
                A("Object");
              }
            }}
          >
            <option>Simple</option>
            <option>Studio</option>
            <option value="Professional">Pro</option>
          </select>
          {[
            ["Select", MousePointer2],
            ["Pan", Hand],
            ["Library", Library],
            ["Text", Type],
            ["Shapes", Shapes],
            ["Pencil", Pencil],
            ["Image", ImagePlus],
            ["Trace", ScanLine],
            ["Audio", Volume2],
            ["Camera", Camera],
            ["Scenes", PanelsTopLeft],
            ["Cast", Users],
            ["Studio", Sparkles],
          ]
            .filter(
              ([name]) =>
                prefs.mode !== "Simple" ||
                !["Trace", "Cast", "Studio", "Pencil"].includes(name),
            )
            .map(([name, Icon]) => (
              <B
                key={name}
                title={name}
                active={
                  name === tool ||
                  (name === mode && tool === "Select" && name !== "Select")
                }
                icon={Icon}
                onClick={() => {
                  if (name !== "Camera") edit();
                  T(["Pencil", "Pan"].includes(name) ? name : "Select");
                  if (
                    [
                      "Library",
                      "Shapes",
                      "Pencil",
                      "Audio",
                      "Trace",
                      "Scenes",
                      "Cast",
                      "Studio",
                    ].includes(name)
                  )
                    M(name);
                  if (name === "Text") {
                    const [tx, ty] = staggerPos(
                      view.x,
                      view.y,
                      current.current.items,
                      view.zoom,
                    );
                    add(
                      create(
                        "Text",
                        {
                          ...textData("Your text", "Pen Sans", 15000 / view.zoom),
                          x: tx,
                          y: ty,
                        },
                        view,
                      ),
                    );
                  }
                  if (name === "Image")
                    document.getElementById("photo").click();
                  if (name === "Camera") A("Camera");
                }}
              >
                {name}
              </B>
            ))}
          <input
            id="photo"
            hidden
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={async (e) => {
              let file = e.target.files[0];
              if (file) {
                let src = await read(file),
                  im = await loadImage(src),
                  w = 42000 / view.zoom;
                add(
                  create(
                    file.name,
                    { image: src, w, h: (w * im.height) / im.width },
                    view,
                  ),
                );
                e.target.value = "";
              }
            }}
          />
          {prefs.mode === "Professional" && (
            <>
              <button
                title="Open production desk"
                onClick={() => DeskOpen(true)}
              >
                Desk
              </button>
              <button
                title="Open program monitor"
                onClick={() => api.monitor()}
              >
                Monitor
              </button>
            </>
          )}
        </nav>
        <aside className="left">
          {mode === "Cast" && (
            <Cast
              catalog={catalog}
              project={p}
              key={o?.id || "new"}
              o={o}
              patch={patch}
              prefs={prefs}
              save={savePrefs}
              add={add}
              view={view}
            />
          )}
          <div hidden={mode !== "Studio"} className="studioHost">
            <Local
              actors={prefs.actors || []}
              catalog={catalog}
              key={sessionKey.current}
              p={p}
              view={view}
              add={add}
              voice={importAudio}
              change={change}
              busy={speech}
              status={Speech}
              text={(t) =>
                add(
                  create(
                    "Script",
                    textData(t, "Pen Sans", 8500 / view.zoom),
                    view,
                  ),
                )
              }
            />
          </div>
          {mode === "Scenes" && (
            <div className="scroll kit">
              <h2>Storyboard</h2>
              <Select
                label="Surface"
                list={["Whiteboard", "Blackboard", "Glassboard", "Notebook"]}
                value={p.paper || "Whiteboard"}
                set={(paper) => change({ paper })}
              />
              <label>
                <input
                  type="checkbox"
                  checked={sticky}
                  onChange={() => Sticky(!sticky)}
                />{" "}
                Snap to centers · Alt bypasses
              </label>
              <button
                onClick={() => {
                  const n =
                    "Scene " +
                    (Math.max(
                      1,
                      ...scenes.map((a) => Number(a.split(" ")[1]) || 0),
                    ) +
                      1);
                  const cam = {
                    ...home,
                    x:
                      Math.max(0, ...items.map((a) => a.cam.x)) + p.width * 1.3,
                  };
                  V(cam);
                  add(
                    create(
                      n,
                      { ...textData(n, "Pen Sans", 125), scene: n },
                      cam,
                    ),
                  );
                }}
              >
                New scene
              </button>
              {scenes.map((n, i) => {
                const first = items.find((a) => (a.scene || "Scene 1") === n);
                return (
                  <div className="row sceneRow" key={n}>
                    <button
                      onClick={() => {
                        choose(first);
                        V(first.cam);
                      }}
                    >
                      <div className="mini">{thumb(first)}</div>
                      {n}
                    </button>
                    <button disabled={!i} onClick={() => sceneOrder(i, -1)}>
                      ↑
                    </button>
                    <button
                      disabled={i === scenes.length - 1}
                      onClick={() => sceneOrder(i, 1)}
                    >
                      ↓
                    </button>
                  </div>
                );
              })}
              <details>
                <summary>Camera transitions</summary>
                <p>
                  Drag onto a sequential main track clip or click to apply to
                  the selection. The first shot opens directly.
                </p>
                {Object.keys(cuts).map((name) => (
                  <button
                    key={name}
                    draggable
                    onDragStart={(e) =>
                      e.dataTransfer.setData("application/x-ink-cut", name)
                    }
                    onClick={() => applySelection(cuts[name])}
                  >
                    {name}
                  </button>
                ))}
              </details>
              <h3>Layers · {selected.length} selected</h3>
              <p>
                Shift-click to select several. Padlocks prevent canvas moves and
                deletion.
              </p>
              <div className="row">
                <button
                  disabled={selected.length < 2}
                  onClick={() => applySelection({ group: uid() })}
                >
                  Group
                </button>
                <button
                  disabled={!o?.group}
                  onClick={() => {
                    applySelection({ group: null });
                    Multi([]);
                  }}
                >
                  Ungroup
                </button>
              </div>
              <details>
                <summary>Layer folders</summary>
                <div className="row">
                  <input
                    placeholder="Folder name"
                    value={folder}
                    onChange={(e) => Folder(e.target.value)}
                  />
                  <button
                    disabled={!selected.length}
                    onClick={() => applySelection({ folder: folder.trim() })}
                  >
                    Assign
                  </button>
                </div>
                <select
                  aria-label="Filter folder"
                  value={filterFolder}
                  onChange={(e) => FilterFolder(e.target.value)}
                >
                  <option value="">All layers</option>
                  {[
                    ...new Set(layers.map((a) => a.folder).filter(Boolean)),
                  ].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
                <p>Assign an empty name to remove a layer from its folder.</p>
              </details>
              <input
                type="search"
                placeholder="Find layer, text or scene"
                aria-label="Find layer"
                value={layerSearch}
                onChange={(e) => LayerSearch(e.target.value)}
              />
              {layers
                .filter(
                  (a) =>
                    (!filterFolder || a.folder === filterFolder) &&
                    [a.name, a.scene, a.text, a.folder]
                      .join(" ")
                      .toLocaleLowerCase()
                      .includes(layerSearch.trim().toLocaleLowerCase()),
                )
                .map((a) => (
                  <div key={a.id} className="layer">
                    <button
                      className={selected.includes(a) ? "active" : ""}
                      onClick={(e) => choose(a, e.shiftKey || e.ctrlKey)}
                    >
                      {a.name}
                    </button>
                    <B
                      title="Toggle visibility"
                      icon={a.invisible ? EyeOff : Eye}
                      onClick={() =>
                        change({
                          items: items.map((v) =>
                            a === v ? { ...v, invisible: !v.invisible } : v,
                          ),
                        })
                      }
                    />
                    <B
                      title="Toggle lock"
                      icon={a.locked ? Lock : Unlock}
                      onClick={() =>
                        change({
                          items: items.map((v) =>
                            a === v ? { ...v, locked: !v.locked } : v,
                          ),
                        })
                      }
                    />
                    <button
                      title="Raise layer"
                      onClick={() => moveLayer(a, -1)}
                    >
                      ↑
                    </button>
                    <button title="Lower layer" onClick={() => moveLayer(a, 1)}>
                      ↓
                    </button>
                  </div>
                ))}
            </div>
          )}
          {prefs.mode === "Simple" && mode === "Library" && (
            <div className="steps9">
              <strong>Make a short explainer</strong>
              <small>
                {items.length
                  ? "Choose the next step or add another illustration below."
                  : "Start with artwork below or a title."}
              </small>
              <div className="row">
                <button
                  onClick={() =>
                    document.querySelector('nav button[title="Text"]')?.click()
                  }
                >
                  Title
                </button>
                <button onClick={() => M("Audio")}>Narrate</button>
                <button
                  onClick={() => {
                    M("Studio");
                    requestAnimationFrame(() => {
                      const el = document.querySelector("details.director");
                      if (el) el.open = true;
                    });
                  }}
                >
                  Script
                </button>
              </div>
            </div>
          )}
          {mode === "Library" && (
            <LibraryPanel
              target={
                o?.svg && !o.actor && !o.text && !o.locked && !o.rig ? o : null
              }
              swap={(asset) => {
                const { w, h } = parse(asset.svg);
                const fit = Math.min(o.w / w, o.h / h);
                patch({
                  svg: asset.svg,
                  name: asset.name,
                  credit: asset.source,
                  pathSource: undefined,
                  route: [],
                  w: w * fit,
                  h: h * fit,
                });
              }}
              project={p}
              view={view}
              {...{ catalog, prefs, save: savePrefs, add: insert, preview: H }}
            />
          )}
          <div className="traceHost" hidden={mode !== "Trace"}>
            <TracePanel
              selected={o}
              preview={H}
              insert={insert}
              save={(a) => savePrefs({ mine: [...a, ...(prefs.mine || [])] })}
            />
          </div>
          {mode === "Shapes" && (
            <>
              <h2>Shapes</h2>
              {Object.entries({
                Rectangle: "M12 32H188V168H12Z",
                Circle: "M100 10A90 90 0 1 1 99.9 10Z",
                Triangle: "M100 10L190 185H10Z",
                Arrow: "M10 100H180M121 38L185 100L121 162",
                Line: "M10 100H190",
                Diamond: "M100 10L190 100L100 190L10 100Z",
              }).map(([n, d]) => (
                <B key={n} icon={Plus} onClick={() => shape(n, d)}>
                  {n}
                </B>
              ))}
            </>
          )}
          {mode === "Pencil" && (
            <>
              <h2>Freehand</h2>
              <p>
                Drag on the board to draw a stroke. Choose Select to finish.
              </p>
              <input
                type="color"
                value={pen}
                onChange={(e) => Pen(e.target.value)}
              />
              <N
                label="Thickness"
                value={thick}
                min={1}
                max={100}
                set={Thick}
              />
              <B icon={Pencil} onClick={() => T("Pencil")}>
                Draw
              </B>
            </>
          )}
          {mode === "Audio" && (
            <div className="scroll">
              <h2>Audio</h2>
              <B
                cls="primary wide"
                icon={recording ? Square : Mic}
                onClick={record}
              >
                {waiting
                  ? waiting + " · Cancel"
                  : recording
                    ? "Stop recording"
                    : "Record narration"}
              </B>
              {(waiting || recording) && (
                <div className="meter11">
                  <meter
                    min="-60"
                    max="0"
                    high="-3"
                    low="-18"
                    optimum="-24"
                    value={level}
                  />
                  <small>
                    {level} dBFS {level >= -2 ? "· lower input" : ""}
                  </small>
                </div>
              )}
              <label className="file">
                Add audio tracks
                <input
                  type="file"
                  multiple
                  accept="audio/*,.m4a,.aac"
                  onChange={async (e) => {
                    let files = [...e.target.files];
                    e.target.value = "";
                    for (let f of files)
                      await importAudio(f, "extra", time ?? 0);
                  }}
                />
              </label>
              <details>
                <summary>Recording &amp; mix settings</summary>
                <label>
                  <input
                    type="checkbox"
                    checked={!!p.masterMix}
                    onChange={(e) => change({ masterMix: e.target.checked })}
                  />{" "}
                  Normalize exported mix
                </label>
                {p.masterMix && (
                  <label>
                    Export loudness
                    <select
                      aria-label="Export loudness"
                      value={p.loudness || 0}
                      onChange={(e) =>
                        change({ loudness: Number(e.target.value) })
                      }
                    >
                      <option value="0">Legacy · −18 dB RMS</option>
                      {[-14, -16, -23].map((v) => (
                        <option key={v} value={v}>
                          {v} LUFS
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <small>
                  Estimated peak headroom and a 12 dB gain limit can lower the
                  result. Preview keeps original levels.
                </small>
                <label>
                  Microphone input
                  <select
                    value={mic}
                    disabled={!!waiting || recording}
                    onChange={(e) => SelectMic(e.target.value)}
                  >
                    <option value="">System microphone</option>
                    {inputs.map((v, i) => (
                      <option value={v.deviceId} key={v.deviceId}>
                        {v.label || "Input " + (i + 1)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Capture processing
                  <select
                    value={filterMic}
                    disabled={!!waiting || recording}
                    onChange={(e) => FilterMic(e.target.value)}
                  >
                    {["System default", "Speech", "Unprocessed"].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <small>
                  Speech requests echo and noise reduction. Unprocessed requests
                  raw input. Hardware support varies.
                </small>
                <label>
                  Recording countdown
                  <select
                    disabled={!!waiting || recording}
                    value={countIn}
                    onChange={(e) => CountIn(+e.target.value)}
                  >
                    {[0, 3, 5, 10].map((n) => (
                      <option value={n} key={n}>
                        {n ? n + " seconds" : "Off"}
                      </option>
                    ))}
                  </select>
                </label>
              </details>
              {["voice", "music", ...(p.sounds || []).map((x) => x.id)].map(
                (slot) => {
                  let t = channels(p).find((x) => x.id === slot),
                    update = (data, gk = "") =>
                      updateTrack(slot, { ...t, ...data }, gk);
                  const singleWord = !!singleWordByTrack[slot];
                  return (
                    <article key={slot} id={"sound-" + slot}>
                      <h3>
                        {slot === "voice"
                          ? "Narration"
                          : slot === "music"
                            ? "Background music"
                            : t.role}
                      </h3>
                      <label className="file">
                        <Upload />
                        {t ? "Add another" : "Import audio"}
                        <input
                          type="file"
                          accept="audio/*,.m4a,.aac"
                          onChange={(e) => {
                            if (e.target.files[0])
                              importAudio(
                                e.target.files[0],
                                t ? "extra" : slot,
                                0,
                                slot === "voice"
                                  ? "Voice"
                                  : slot === "music"
                                    ? "Music"
                                    : t?.role || "Effects",
                              );
                            e.target.value = "";
                          }}
                        />
                      </label>
                      {t && (
                        <>
                          <p>{t.name}</p>
                          {t.role === "Voice" && (
                            <>
                              <B
                                disabled={!!working}
                                onClick={async () => {
                                  Working("voice");
                                  try {
                                    const srcBuf = buffers.get(t.src);
                                    if (!srcBuf) throw Error("Audio source has not loaded");
                                    const length = srcBuf.duration;
                                    const bytes = await wav(
                                      {
                                        voice: {
                                          ...t,
                                          trim: 0,
                                          length,
                                          start: 0,
                                          volume: 1,
                                          mute: false,
                                          fade: 0,
                                          enhance: false,
                                          pan: 0,
                                        },
                                      },
                                      length,
                                    );
                                    const cues = await api.lips(bytes);
                                    if (current.current === p) update({ cues });
                                    else Saved("Board changed · analyze again");
                                  } finally {
                                    Working("");
                                  }
                                }}
                              >
                                {working === "voice"
                                  ? "Analyzing speech…"
                                  : t.cues?.length
                                    ? "Refresh lip sync"
                                    : "Analyze lip sync"}
                              </B>
                              {t.cues?.length > 0 && (
                                <p>
                                  {t.cues.length} mouth cues · Enable voice sync
                                  in Character studio
                                </p>
                              )}
                            </>
                          )}
                          <WaveEdit
                            key={t.src.slice(-60)}
                            t={t}
                            update={update}
                          />
                          <div className="row">
                            <B
                              active={!!t.mute}
                              onClick={() => update({ mute: !t.mute })}
                            >
                              Mute
                            </B>
                            <B
                              active={!!t.solo}
                              onClick={() => update({ solo: !t.solo })}
                            >
                              Solo
                            </B>
                          </div>
                          <Select
                            label="Role"
                            list={["Voice", "Music", "Effects"]}
                            value={t.role}
                            set={(role) => update({ role })}
                          />
                          <label>
                            Pan
                            <input
                              type="range"
                              min={-1}
                              max={1}
                              step={0.05}
                              value={t.pan || 0}
                              onChange={(e) =>
                                update(
                                  { pan: +e.target.value },
                                  "track-pan:" + slot,
                                )
                              }
                            />
                          </label>
                          <label>
                            Remove electrical hum
                            <select
                              aria-label="Remove electrical hum"
                              value={t.hum || 0}
                              onChange={(e) => update({ hum: +e.target.value })}
                            >
                              <option value="0">Off</option>
                              <option value="50">50 Hz + harmonics</option>
                              <option value="60">60 Hz + harmonics</option>
                            </select>
                          </label>
                          {t.role === "Voice" && (
                            <button
                              onClick={() => {
                                const srcBuf = buffers.get(t.src);
                                if (!srcBuf) return;
                                const range = voiceEdges(srcBuf, t);
                                if (range) update(range);
                                else
                                  notify(
                                    "No speech above the silence threshold.",
                                  );
                              }}
                            >
                              Trim quiet ends
                            </button>
                          )}
                          <N label="De-ess · max dB" min={0} max={12} value={t.deEss || 0} set={deEss=>update({deEss})}/>
                          <Mixer {...{ t, update }} />
                          <label>
                            <input
                              type="checkbox"
                              checked={!!t.enhance}
                              onChange={() => update({ enhance: !t.enhance })}
                            />{" "}
                            Enhance speech
                          </label>
                          <label>
                            <input
                              type="checkbox"
                              checked={!!t.gate}
                              onChange={(e) =>
                                update({ gate: e.target.checked })
                              }
                            />
                            Noise gate and peak normalization
                          </label>
                          <button
                            onClick={async () => {
                              const data = await wav(
                                {
                                  voice: {
                                    ...t,
                                    start: 0,
                                    mute: false,
                                    solo: false,
                                  },
                                },
                                t.length,
                              );
                              if (data)
                                await api.writeAsset(t.name, "wav", data);
                            }}
                          >
                            Save trimmed WAV
                          </button>
                          <label>
                            <input
                              type="checkbox"
                              checked={singleWord}
                              onChange={(e) =>
                                setSingleWordByTrack((prev) => ({
                                  ...prev,
                                  [slot]: e.target.checked,
                                }))
                              }
                            />
                            One word per English caption
                          </label>
                          <B
                            disabled={!!speech}
                            onClick={async () => {
                              try {
                                let captions = await recognize(
                                  t,
                                  Speech,
                                  singleWord ? 1 : 8,
                                );
                                if (
                                  !channels(current.current).some(
                                    (x) => x.src === t.src,
                                  )
                                )
                                  return;
                                history(current.current);
                                P({ ...current.current, captions });
                              } finally {
                                Speech("");
                              }
                            }}
                          >
                            {speech || "Auto captions · English"}
                          </B>

                          <div className="fields">
                            <N
                              label="Start (s)"
                              value={t.start}
                              set={(v) => update({ start: v })}
                              min={0}
                              step={0.1}
                            />
                            <N
                              label="Trim in (s)"
                              value={t.trim}
                              set={(v) =>
                                update({
                                  trim: v,
                                  length: Math.min(
                                    t.length,
                                    (buffers.get(t.src)?.duration || t.length + v) - v,
                                  ),
                                })
                              }
                              min={0}
                              max={Math.max(0, (buffers.get(t.src)?.duration || 0.01) - 0.01)}
                              step={0.1}
                            />
                            <N
                              label="Length (s)"
                              value={t.length}
                              set={(v) => update({ length: v })}
                              min={0.01}
                              max={Math.max(0.01, (buffers.get(t.src)?.duration || 0.01) - t.trim)}
                              step={0.1}
                            />
                            <N
                              label="Fade (s)"
                              value={t.fade}
                              set={(v) => update({ fade: v })}
                              min={0}
                              step={0.1}
                            />
                          </div>
                          <label>
                            Volume {Math.round(t.volume * 100)}%
                            <input
                              type="range"
                              min={0}
                              max={2}
                              step=".01"
                              value={t.volume}
                              onChange={(e) =>
                                update(
                                  { volume: +e.target.value },
                                  "track-vol:" + slot,
                                )
                              }
                            />
                          </label>
                          <B
                            icon={Trash2}
                            onClick={() => updateTrack(slot, null)}
                          >
                            Remove
                          </B>
                        </>
                      )}
                    </article>
                  );
                },
              )}
              <label>
                <input
                  type="checkbox"
                  checked={p.duck}
                  onChange={() => change({ duck: !p.duck })}
                />{" "}
                Lower music under narration
              </label>
              <h3>Captions</h3>
              <label className="file">
                Import SRT / VTT
                <input
                  type="file"
                  accept=".srt,.vtt"
                  onChange={async (e) => {
                    let f = e.target.files[0];
                    e.target.value = "";
                    if (f) change({ captions: parseSRT(await f.text()) });
                  }}
                />
              </label>
              <B
                onClick={() =>
                  change({
                    captions: [
                      ...(p.captions || []),
                      { start: cursor, end: cursor + 2, text: "Caption" },
                    ],
                  })
                }
              >
                Add caption here
              </B>
              {!!p.captions?.length && (
                <B onClick={() => saveSRT(p)}>Export SRT</B>
              )}
              {!!p.captions?.length && (
                <B onClick={() => saveSRT(p, true)}>Export WebVTT</B>
              )}
              {p.captions?.map((s, i) => {
                const set = (data, gk = "") =>
                  change(
                    {
                      captions: p.captions.map((k, j) =>
                        i === j ? { ...k, ...data } : k,
                      ),
                    },
                    true,
                    gk,
                  );
                return (
                  <article key={i}>
                    <textarea
                      value={s.text}
                      onChange={(e) =>
                        set({ text: e.target.value }, "caption-text:" + i)
                      }
                    />
                    <div className="fields">
                      <N
                        label="From (s)"
                        min={0}
                        max={s.end - 0.01}
                        step={0.1}
                        value={s.start}
                        set={(start) => set({ start })}
                      />
                      <N
                        label="To (s)"
                        min={s.start + 0.01}
                        step={0.1}
                        value={s.end}
                        set={(end) => set({ end })}
                      />
                    </div>
                    <B
                      icon={Trash2}
                      onClick={() =>
                        change({
                          captions: p.captions.filter((_, j) => i !== j),
                        })
                      }
                    >
                      Remove caption
                    </B>
                  </article>
                );
              })}
            </div>
          )}
        </aside>
        <div className="workspace">
          <div className="bar">
            <B icon={Frame} title="Video dimensions" onClick={() => Z(true)}>
              {p.width} × {p.height}
            </B>
            {time != null ? (
              <B
                cls="active"
                icon={Pencil}
                onClick={() => {
                  V(cam);
                  edit();
                }}
              >
                Edit this view
              </B>
            ) : (
              <span>
                {tool === "Pan"
                  ? "Drag to pan"
                  : tool === "Pencil"
                    ? "Draw on the board"
                    : "Edit mode"}
              </span>
            )}
            <B
              icon={Grid2x2}
              title="Snap to 40 unit grid"
              active={grid}
              onClick={() => G(!grid)}
            />
          </div>
          <div className="surround" style={{ containerType: "size" }}>
            <div
              ref={holder}
              className="board"
              style={{
                width: "min(100cqw, " + (100 * p.width) / p.height + "cqh)",
                aspectRatio: p.width + "/" + p.height,
                cursor:
                  tool === "Pan"
                    ? "grab"
                    : tool === "Pencil"
                      ? "crosshair"
                      : "default",
              }}
              onDoubleClick={() => {
                if (o?.text && !o.locked && tool === "Select" && time == null) {
                  if (o.customInk) {
                    notify("Edit traced handwriting in the Object inspector");
                    return;
                  }
                  Inline(o.id);
                }
              }}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                let data = e.dataTransfer.getData("application/ink");
                if (data) {
                  try {
                    const parsed = JSON.parse(data);
                    if (parsed && typeof parsed.svg === "string")
                      insert(parsed, point(e));
                  } catch {}
                }
              }}
              onWheel={(e) => {
                let k = clamp(cam.zoom * Math.exp(-e.deltaY * 0.0015), 1, 3000),
                  [x, y] = point(e);
                updateCam({
                  zoom: k,
                  x: x + ((cam.x - x) * cam.zoom) / k,
                  y: y + ((cam.y - y) * cam.zoom) / k,
                });
              }}
            >
              {inline && inline === o?.id && box.length === 4 && (
                <InlineType
                  key={inline}
                  o={o}
                  box={box}
                  apply={(t) => patch(textData(t, o.font, o.h))}
                  close={() => Inline("")}
                />
              )}
              {prefs.safeZones && time == null && (
                <div className="safeZone" aria-hidden="true" />
              )}
              {prefs.flight && tab === "Camera" && time == null && (
                <Flight
                  p={p}
                  {...{ items, index, plan }}
                  stage={stage.current}
                />
              )}
              {prefs.flight &&
                tab === "Camera" &&
                time == null &&
                stage.current &&
                !!p.cameraCues?.length && (
                  <CanvasCues
                    stage={stage.current}
                    keys={p.cameraCues}
                    {...{ view, size, change }}
                  />
                )}
              {prefs.rulers && time == null && (
                <>
                  <div className="ruler topRule">
                    {Array.from({ length: 10 }, (_, i) => (
                      <small key={i}>{Math.round((i * p.width) / 10)}</small>
                    ))}
                  </div>
                  <div className="ruler sideRule">
                    {Array.from({ length: 6 }, (_, i) => (
                      <small key={i}>{Math.round((i * p.height) / 6)}</small>
                    ))}
                  </div>
                </>
              )}
              {grid && time == null && (() => {
                const step = (((40 * size[1]) / 1080) * cam.zoom) / 100;
                const [ox, oy] = stage.current
                  ? stage.current.project(0, 0)
                  : [0.5, 0.5];
                return (
                  <div
                    className="grid"
                    style={{
                      backgroundSize: step + "px " + step + "px",
                      backgroundPosition:
                        ox * size[0] + "px " + oy * size[1] + "px",
                    }}
                  />
                );
              })()}
              {time == null && (
                <svg className="selection guides">
                  {guides.map((l, i) => (
                    <polyline
                      key={i}
                      points={l.join(" ")}
                      stroke="#e8559b"
                      strokeDasharray="5 3"
                    />
                  ))}
                  {selected
                    .filter((v) => v !== o && !v.invisible)
                    .map((v) => (
                      <polygon
                        key={v.id}
                        points={stage.current
                          ?.bounds(v)
                          .map(([x, y]) => [x * size[0], y * size[1]])
                          .join(" ")}
                      />
                    ))}
                </svg>
              )}
              {box.length > 0 &&
                tool === "Select" &&
                o &&
                !o.locked &&
                !o.invisible &&
                (() => {
                  const mx = (box[0][0] + box[1][0]) / 2,
                    my = (box[0][1] + box[1][1]) / 2,
                    cx = (box[0][0] + box[2][0]) / 2,
                    cy = (box[0][1] + box[2][1]) / 2;
                  const len = Math.hypot(mx - cx, my - cy) || 1;
                  const rx = mx + ((mx - cx) / len) * 22,
                    ry = my + ((my - cy) / len) * 22;
                  const cursors = [
                    "nwse-resize",
                    "ns-resize",
                    "nesw-resize",
                    "ew-resize",
                  ];
                  return (
                    <svg className="selection">
                      <polygon points={box.join(" ")} />
                      {box.map(([x, y], i) => {
                        const deg =
                          (((o.angle || 0) + [0, 90, 180, 270][i]) % 360 +
                            360) %
                          360;
                        const sector = Math.round(deg / 45) % 4;
                        return (
                          <circle
                            data-action="size"
                            key={i}
                            cx={x}
                            cy={y}
                            r="6"
                            style={{ cursor: cursors[sector] }}
                          />
                        );
                      })}
                      <circle
                        className="rotation"
                        data-action="rotate"
                        cx={rx}
                        cy={ry}
                        r={7}
                      />
                    </svg>
                  );
                })()}
            </div>
          </div>
          <div className="zoomer">
            <B
              title="Zoom out"
              icon={Minus}
              onClick={() => updateCam({ zoom: Math.max(1, cam.zoom / 1.2) })}
            />
            <B
              title="Reset camera"
              onClick={() => {
                edit();
                V(home);
              }}
            >
              {Math.round(cam.zoom)}%
            </B>
            <B
              title="Zoom in"
              icon={Plus}
              onClick={() =>
                updateCam({ zoom: Math.min(3000, cam.zoom * 1.2) })
              }
            />
            <em />
            <B icon={Maximize} title="Fit board" onClick={() => fit(items)} />
          </div>
        </div>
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
                              document.querySelector(".right textarea")
                                ?.value === o.text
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
                        <details
                          onToggle={(e) => NodesOpen(e.currentTarget.open)}
                        >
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
                      list={[
                        "Smooth",
                        "Linear",
                        "Ease in",
                        "Ease out",
                        "Bézier",
                      ]}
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
                          if (parts.length < 2)
                            return notify("Only one path");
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
                    Track 1 controls the camera. Choose a base clip to change
                    the camera path.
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
                      list={[
                        "Smooth",
                        "Linear",
                        "Ease in",
                        "Ease out",
                        "Bézier",
                      ]}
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
                    <label><input type="checkbox" disabled={o.locked} checked={!!o.hideHand}
                      onChange={e=>patch({hideHand:e.target.checked})}/> Hide hand on this drawing</label>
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
                        if (p.profile === "Custom")
                          style.customHand = p.customHand;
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
      </section>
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
          <B
            icon={SkipForward}
            title="Last frame"
            onClick={() => seek(total)}
          />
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
                                  ((e.clientX - r.left) / r.width) *
                                    total *
                                    100,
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
                            left: (plan[i].start / Math.max(1e-6, total)) * 100 + "%",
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
                          onFocus={() =>
                            Hint(a.name + " · " + a.duration + "s")
                          }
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
            {channels(p).map((a) => {
              let key = a.id;
              return a ? (
                <div
                  key={key}
                  title={a.name}
                  className={"wave " + a.role.toLowerCase()}
                  style={{
                    marginLeft: (a.start / Math.max(1e-6, total)) * 100 + "%",
                    width: (a.length / Math.max(1e-6, total)) * 100 + "%",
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
                  <span>
                    {a.role} · {a.name}
                  </span>
                  <svg
                    preserveAspectRatio="none"
                    viewBox={[
                      (220 * a.trim) / Math.max(1e-6, buffers.get(a.src)?.duration || 1),
                      0,
                      (220 * a.length) / Math.max(1e-6, buffers.get(a.src)?.duration || 1),
                      44,
                    ].join(" ")}
                  >
                    <path d={waveform(a.src)} />
                  </svg>
                </div>
              ) : null;
            })}
            <i style={{ left: (cursor / (total || 1)) * 100 + "%" }} />
          </div>
        </div>
      </footer>
      {paths && o && (
        <StrokeEditor o={o} patch={patch} close={() => Paths(false)} />
      )}
      {preview && (
        <Preview
          project={p}
          asset={preview}
          close={() => H(null)}
          add={insert}
        />
      )}
      {hub && (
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
                onClick={() => Hub("")}
              >
                <X size={18} />
              </button>
            </div>
            <h1>
              {hub === "start"
                ? "What will you draw today?"
                : "Recovery history"}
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
                  <B icon={History} onClick={() => Hub("history")}>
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
                  <p>
                    Projects you save or open on this computer will appear here.
                  </p>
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
                  <button onClick={() => Hub("start")}>← Project home</button>
                  <p>
                    Up to five versions per session. Restore a copy and use Save
                    as to keep it.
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
      )}
      {about && (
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
                  <button onClick={() => setAbout(false)}>Close</button>
                </div>
              </>
            ) : (
              <>
                <p role="status">Loading InkTrail details…</p>
                <div className="row">
                  <button onClick={() => setAbout(false)}>Close</button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
      {modal && (
        <div className="modal">
          <div
            className="dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Export video"
          >
            <h2>
              Export video{" "}
              {progress === null && (
                <B icon={X} title="Close" onClick={() => Z(false)} />
              )}
            </h2>
            {progress === null ? (
              <>
                <GapReview {...{p,total,plan,change}} jump={t=>{Z(false);seek(t)}} />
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
                    list={[
                      "MP4",
                      "WebM",
                      "GIF",
                      "PNG",
                      "HEVC",
                      "AV1",
                      "ProRes",
                    ]}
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

                {range === "Selected clips" && !selected.length && (
                  <p role="alert">
                    Select at least one clip before exporting Selected clips.
                  </p>
                )}

                <B
                  cls="primary"
                  icon={Download}
                  disabled={
                    !total ||
                    recording ||
                    (range === "Selected clips" && !selected.length)
                  }
                  onClick={() => render()}
                >
                  Save {format}
                </B>
                <button
                  disabled={
                    !total ||
                    recording ||
                    (range === "Selected clips" && !selected.length)
                  }
                  onClick={() => render(false, p, false, null, true)}
                >
                  Render {format} in background
                </button>
                <small>
                  Exports a snapshot while you edit. Keep this board open. Click
                  the percentage to pause or cancel. Background export uses
                  additional memory.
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
                    notes. SVGs are original source drawings with a JSON
                    timeline. Open external SVGs only from trusted projects.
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
                  Includes rendered video, separate WAV tracks and editable
                  InkTrail source.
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
                {background && (
                  <button onClick={() => Z(false)}>Keep editing</button>
                )}
                <B disabled={finishing} onClick={cancelExport}>
                  Cancel
                </B>
              </>
            )}
          </div>
        </div>
      )}
      {notice && (
        <div className="toast" role="alert">
          <span>{notice}</span>
          <button
            aria-label="Dismiss notification"
            onClick={() => setNotice("")}
          >
            ×
          </button>
        </div>
      )}
    </main>
  );
}
async function loadBoard(data, omega = false, mixOnly = false) {
  let next = await unpackProject(data, blank(), omega);
  if (
    ![1, 2].includes(next.version) ||
    !Array.isArray(next.items) ||
    ![24, 30, 60].includes(next.fps) ||
    ![next.width, next.height].every(
      (n) => Number.isInteger(n) && n >= 64 && n <= 4096,
    )
  )
    throw Error("Invalid InkTrail project");
  if (
    next.cameraCues &&
    (!Array.isArray(next.cameraCues) ||
      next.cameraCues.some(
        (k, i) =>
          !k?.cam ||
          !Number.isFinite(k.time) ||
          k.time < 0 ||
          (i && k.time <= next.cameraCues[i - 1].time) ||
          !Object.keys(home).every((n) => Number.isFinite(k.cam[n])) ||
          k.cam.zoom <= 0,
      ))
  )
    throw Error("Invalid camera timeline");
  if (!mixOnly) await prepareGrips(next);
  if (!mixOnly) {
    if (next.customHand)
      registerHand(next.customHand, await loadImage(next.customHand));
    next.version = 2;
    const registered = new Set();
    for (let item of next.items) {
      const handImage = item.penStyle?.customHand;
      if (handImage && !registered.has(handImage)) {
        registerHand(handImage, await loadImage(handImage));
        registered.add(handImage);
      }
      if (item.video && !videos.has(item.id)) await loadVideo(item);
      if (item.svg) parse(item.svg);
      if (item.image) await loadImage(item.image);
      if (item.motion && !Array.isArray(item.motion))
        throw Error("Invalid object motion");
      if (
        ![item.x, item.y, item.w, item.h, item.duration].every(
          Number.isFinite,
        ) ||
        !item.cam ||
        !Array.isArray(item.keys)
      )
        throw Error("Damaged object");
    }
  }
  for (let t of channels(next)) {
    if (
      !Number.isFinite(t.start + t.length + t.trim + t.volume) ||
      t.length <= 0 ||
      t.start < 0 ||
      t.trim < 0
    )
      throw Error("Invalid audio clip");
    await decode(t.src);
  }
  return next;
}

async function drawFrames(
  p,
  from,
  frames,
  started,
  stage,
  jobID,
  cacheMB,
  cancel,
  pauseRef,
  J,
  Eta,
) {
  const board = p,
    items = p.items;
  let start = performance.now();
  await prepareGrips(p);
  const cached = await checkpoints(jobID, cacheMB);
  let reused = 0,
    full = false;
  for (let i = 0; i < frames && !cancel.current; i++) {
    if (pauseRef.current) {
      const wait = performance.now();
      while (pauseRef.current && !cancel.current)
        await new Promise((r) => setTimeout(r, 120));
      start += performance.now() - wait;
    }
    if (cancel.current) break;
    if (i % 5 === 0)
      Eta(
        started +
          (cached
            ? " · " + reused + " reused" + (full ? " · cache full" : "")
            : "") +
          " · " +
          Math.ceil(
            ((performance.now() - start) / 1000 / Math.max(i, 1)) *
              (frames - i),
          ) +
          "s remaining",
      );
    const prior = await cached?.read(i);
    if (prior) {
      await api.frame(prior);
      reused++;
      J((i + 1) / frames);
      continue;
    }
    const t = from + i / p.fps;
    await syncVideos(items, t, true);
    let canvas = stage.render(
      board,
      directorCamera(p, t),
      t,
      p.width,
      p.height,
    );
    let blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
    if (!blob) throw Error("Failed to encode frame");
    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (cached && !full) full = !(await cached.write(i, bytes));
    await api.frame(bytes);
    if (i % 5 === 0 || i + 1 === frames) J((i + 1) / frames);
  }
}
if (api.receive) {
  const paused = { current: false };
  api.pause((flag) => (paused.current = flag));
  const fail = (e) => api.report("failed", String(e?.message || e));
  window.addEventListener("error", (e) => fail(e.error || e.message));
  api.receive(async ({ bytes, from, frames, started, jobID, cacheMB }) => {
    try {
      api.report("ready");
      const board = await loadBoard(bytes);
      await Promise.all(
        [...new Set(board.items.map((o) => o.font).filter(Boolean))].map((f) =>
          document.fonts.load("20px " + JSON.stringify(f)).catch(() => []),
        ),
      );
      await document.fonts.ready;
      let eta = "Preparing…";
      await drawFrames(
        board,
        from,
        frames,
        started,
        new Stage(),
        jobID,
        cacheMB,
        { current: false },
        paused,
        (v) => api.report(v, eta),
        (s) => (eta = s),
      );
      api.report("done");
    } catch (e) {
      fail(e);
    }
  });
} else createRoot(document.getElementById("root")).render(<ErrorBoundary><App /></ErrorBoundary>);

function Review({ p, total, plan, fonts }) {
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
