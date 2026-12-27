import React, {
  useState as state,
  useRef as ref,
  useEffect as effect,
} from "react";
import {
  Search,
  Trash2,
  Star,
  Eye,
  Upload,
  FolderOpen,
  X,
  Plus,
} from "lucide-react";
import { Stage, home, create, uid, parse } from "./engine";
import { HoverArt } from "./workspace";
import { B, Select, thumb, notify, describe } from "./studio-ui";

const api = window.ink;

export const LibraryPanel = React.memo(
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
          {["Semiflat", "Story cast"].map((term) => (
            <B
              key={term}
              active={q === term}
              onClick={() => {
                Q(q === term ? "" : term);
                C("All categories");
                F("All");
                Meaning(null);
                K("All artwork");
                setMono(false);
              }}
            >
              {term === "Semiflat" ? "Semi-flat scenes" : term}
            </B>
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

export function Preview({ asset, close, add, project }) {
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
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-label={asset.name}
      >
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
