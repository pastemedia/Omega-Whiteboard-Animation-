import { HoverArt } from "./workspace";
import { direct } from "./workbench";
import React, { useState, useEffect } from "react";
import topics from "./blueprints.cjs";
import { create, home, label } from "./engine";
const accents = ["#087b74", "#a54729", "#4853ac", "#8a3c75", "#206488"];
export async function compose(
  { name, icon, beats, category, layout, art, tour },
  seconds = 0,
  frame = "Wide",
) {
  if (art || seconds || frame !== "Wide") {
    const icons = art
      ? [
          "t-" + ["sparkles", "book", "bulb", "star", "presentation"][layout],
          ...art,
        ]
      : [icon, "t-bulb", "t-list", "t-circle-check"];
    const board = await direct(
      [name, ...beats].join("\n"),
      [],
      ["Lagoon", "Clay", "Orchid", "Forest", "Ocean"][layout],
      seconds || 24,
      frame,
      0,
      icons,
    );
    if (tour)
      board.items.forEach((item, i) => {
        if (i % 2 === 0) {
          item.dynamics = true;
          item.corner = true;
          item.bend = (layout - 2) * 5;
        } else
          item.keys = [
            {
              f: 1,
              cam: {
                ...item.cam,
                zoom: 103 + layout,
                x: item.cam.x + (i % 4 === 1 ? -1 : 1) * 24,
              },
            },
          ];
      });
    return { ...board, name };
  }

  const ids = [icon, "t-bulb", "t-list", "t-circle-check"];
  const assets = await window.ink.art(ids);
  const items = [];
  const color = accents[layout];
  for (const [i, text] of [name, ...beats].entries()) {
    const vertical = layout === 1 || layout === 4;
    const cam = {
      ...home,
      x: layout === 1 ? 0 : layout === 3 ? 2400 * (i % 2) : i * 2280,
      y:
        layout === 1
          ? i * 1320
          : layout === 3
            ? Math.floor(i / 2) * 1440
            : layout === 4
              ? (i % 2) * 300
              : 0,
    };
    const side = layout === 2 ? 1 : layout === 3 && i % 2 ? 1 : -1;
    const x = cam.x + (vertical ? 0 : side * 560),
      y = cam.y + (vertical ? -150 : 0);
    const size = vertical ? 396 : 476;
    const art = assets[i];
    if (!art) throw Error("Missing template artwork " + ids[i]);
    items.push(
      create(
        i ? "Step " + i : category,
        {
          svg: art,
          color,
          x,
          y,
          w: size,
          h: size,
          transition: 0.75,
          duration: 1.25,
          pause: 0.08,
          bend: layout === 4 ? 10 : 0,
        },
        cam,
      ),
    );
    const add = (s, offset, height, accent, small) => {
      const font = small
        ? "Pen Sans"
        : layout === 4
          ? "Pen Script"
          : "Pen Sans";
      let { svg, ratio } = label(s, font);
      const h = Math.min(height, (vertical ? 1540 : 990) / ratio);
      items.push(
        create(
          s,
          {
            text: s,
            font,
            svg,
            w: h * ratio,
            h,
            x: cam.x - (vertical ? 0 : side * 280),
            y: cam.y + offset,
            color: accent,
            duration: small ? 0.55 : 2.2,
            transition: 0,
            pause: small ? 0.06 : 1.2,
            effect: small ? "Fade" : "Draw",
            keys: small ? [] : [{ f: 1, cam: { ...cam, zoom: 105 } }],
          },
          cam,
        ),
      );
    };
    add(
      i ? "0" + i + "  /  03" : category.toUpperCase(),
      vertical ? 126 : -114,
      66,
      color,
      true,
    );
    add(text, vertical ? 260 : 38, 148, "#162840", false);
  }
  return { items, name };
}
function ShotPreview({ topic, cover }) {
  const [art, Art] = useState([]),
    [step, Step] = useState(0);
  useEffect(() => {
    let live = true,
      timer;
    Art([]);
    Step(0);
    const delayed = setTimeout(async () => {
      try {
        const rows = await window.ink.art(
          topic.art || ["t-bulb", "t-list", "t-circle-check"],
        );
        if (!live || !rows.length || rows.some((s) => !s)) return;
        Art(rows);
        const reduced = window.matchMedia?.(
          "(prefers-reduced-motion: reduce)",
        )?.matches;
        if (!reduced)
          timer = setInterval(() => Step((n) => (n + 1) % rows.length), 2500);
      } catch {
        /* Keep the cover visible if this local preview cannot load. */
      }
    }, 280);
    return () => {
      live = false;
      clearTimeout(delayed);
      clearInterval(timer);
    };
  }, [topic]);
  return art.length && art[step] ? (
    <>
      <HoverArt key={step} svg={art[step]} />
      <strong>{topic.beats[step]}</strong>
    </>
  ) : (
    cover
  );
}
export function Templates({ choose }) {
  const [animate, Animate] = useState(false),
    [active, Active] = useState(null);
  const [seconds, duration] = useState(0),
    [frame, setFrame] = useState("Wide");
  const [query, find] = useState(""),
    [category, select] = useState("All"),
    [icons, set] = useState({});
  useEffect(() => {
    let alive = true;
    const ids = [...new Set(topics.map((t) => t.icon))];
    window.ink
      .art(ids)
      .then((rows) => {
        if (!alive) return;
        set(
          Object.fromEntries(
            ids.map((id, i) => [
              id,
              "data:image/svg+xml," + encodeURIComponent(rows[i]),
            ]),
          ),
        );
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const categories = React.useMemo(
    () => ["All", ...new Set(topics.map((t) => t.category))],
    [],
  );
  const result = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return topics.filter(
      (t) =>
        (category === "All" || t.category === category) &&
        (!q || [t.name, ...t.beats].join(" ").toLowerCase().includes(q)),
    );
  }, [category, query]);
  return (
    <div className="catalogue">
      <div className="row">
        <strong>Storyboards · {result.length}</strong>
        <input
          type="search"
          placeholder="Find a video topic"
          aria-label="Search storyboards"
          value={query}
          onChange={(e) => find(e.target.value)}
        />
        <select
          aria-label="Storyboard category"
          value={category}
          onChange={(e) => select(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <div className="row storyOptions">
        <label>
          <input
            type="checkbox"
            checked={animate}
            onChange={(e) => Animate(e.target.checked)}
          />{" "}
          Animate previews
        </label>
        <label>
          Length
          <select
            aria-label="Storyboard length"
            value={seconds}
            onChange={(e) => duration(+e.target.value)}
          >
            <option value={0}>Original</option>
            {[15, 30, 60, 90].map((n) => (
              <option key={n} value={n}>
                {n}s
              </option>
            ))}
          </select>
        </label>
        <label>
          Frame
          <select
            aria-label="Storyboard frame"
            value={frame}
            onChange={(e) => setFrame(e.target.value)}
          >
            <option>Wide</option>
            <option>Square</option>
            <option>Tall</option>
          </select>
        </label>
      </div>
      <div className="storyGrid">
        {result.map((t) => (
          <button
            key={t.name}
            onPointerEnter={() => animate && Active(t)}
            onPointerLeave={() => animate && Active(null)}
            onFocus={() => animate && Active(t)}
            onBlur={() => animate && Active(null)}
            aria-label={t.name}
            title={t.beats.join(" → ")}
            onClick={() => choose(() => compose(t, seconds, frame))}
          >
            <div
              style={{
                background: [
                  "#bceede",
                  "#ffddba",
                  "#dadeff",
                  "#f6d6ec",
                  "#c1e6ff",
                ][t.layout],
              }}
            >
              {animate && active === t ? (
                <ShotPreview topic={t} cover={<strong>{t.name}</strong>} />
              ) : (
                <>
                  <img
                    loading="lazy"
                    decoding="async"
                    src={icons[t.icon]}
                    alt=""
                  />
                  <strong>{t.name}</strong>
                </>
              )}
            </div>
            <small>{t.category} · 4 shots</small>
            <span>{animate && active === t ? t.name : t.beats[0]}</span>
          </button>
        ))}
        {!result.length && <p>Try another topic or category.</p>}
      </div>
    </div>
  );
}
