import { rig } from "./sketchbook.cjs";
import { shotLengths } from "./pace";
import { buffers } from "./audio";
import { schedule } from "./motion";
import { Display } from "./workspace";
import React, { useState, useMemo } from "react";
import { create, home, label, parse, ink } from "./engine";
import { channels, wav } from "./audio";
const api = window.ink;
export function smoothLine(points) {
  if (points.length < 3) return points.join(" L");
  let d = points[0].join(" ");
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i],
      [a, b] = points[i + 1];
    d += " Q" + x + " " + y + " " + (x + a) / 2 + " " + (y + b) / 2;
  }
  return d + " L" + points.at(-1).join(" ");
}
export function LetterPad({ o, prefs, savePrefs, patch }) {
  const [lines, set] = useState([]),
    [name, N] = useState(""),
    [style, S] = useState("Personal");
  const [alphabet, Alphabet] = useState("Meetei Mayek");
  const guides = {
    "Meetei Mayek": Array.from({ length: 50 }, (_, i) =>
      String.fromCodePoint(i < 40 ? 0xabc0 + i : 0xabf0 + i - 40),
    ).join(""),
    English: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
    Devanagari: "अआइईउऊऋएऐओऔकखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह",
    Bengali: "অআইঈউঊঋএঐওঔকখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযরলশষসহ",
    Assamese: "অআইঈউঊঋএঐওঔকখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযৰলৱশষসহ",
    Tamil: "அஆஇஈஉஊஎஏஐஒஓஔகஙசஞடணதநபமயரலவழளறன",
    Telugu: "అఆఇఈఉఊఋఎఏఐఒఓఔకఖగఘఙచఛజఝఞటఠడఢణతథదధనపఫబభమయరలవశషసహ",
    Kannada: "ಅಆಇಈಉಊಋಎಏಐಒಓಔಕಖಗಘಙಚಛಜಝಞಟಠಡಢಣತಥದಧನಪಫಬಭಮಯರಲವಶಷಸಹ",
    Malayalam: "അആഇഈഉഊഋഎഏഐഒഓഔകഖഗഘങചഛജഝഞടഠഡഢണതഥദധനപഫബഭമയരലവശഷസഹ",
    Gujarati: "અઆઇઈઉઊઋએઐઓઔકખગઘઙચછજઝઞટઠડઢણતથદધનપફબભમયરલવશષસહ",
    Gurmukhi: "ੳਅੲਸਹਕਖਗਘਙਚਛਜਝਞਟਠਡਢਣਤਥਦਧਨਪਫਬਭਮਯਰਲਵੜ",
    Odia: "ଅଆଇଈଉଊଋଏଐଓଔକଖଗଘଙଚଛଜଝଞଟଠଡଢଣତଥଦଧନପଫବଭମଯରଲଵଶଷସହ",
    Arabic: "ابتثجحخدذرزسشصضطظعغفقكلمنهوي",
    Urdu: "ابپتٹثجچحخدڈذرڑزژسشصضطظعغفقکگلمنوہی",
  };
  const bank = prefs.lettering || {},
    word = name.trim() || o.text.trim();
  function draw(e, start = false) {
    if (!start && !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const ctm = e.currentTarget.getScreenCTM();
    if (!ctm) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const pt = [Math.round(p.x), Math.round(p.y)];
    set((prev) =>
      start || !prev.length
        ? [...prev, [pt]]
        : [...prev.slice(0, -1), [...prev.at(-1), pt]],
    );
  }
  function write(t) {
    const dict = bank[style] || {},
      keys = Object.keys(dict).sort((a, b) => b.length - a.length);
    let x = 0,
      body = "";
    while (t.length) {
      if (/^\s/.test(t)) {
        x += 34;
        t = t.slice(1);
        continue;
      }
      const key = keys.find((k) => t.startsWith(k));
      if (!key) throw Error("Record a sample for " + t.slice(0, 8));
      const a = dict[key];
      for (const path of a.lines)
        body +=
          '<path d="M' +
          smoothLine(path.map(([u, v]) => [x + u - a.min + 5, v])) +
          '"/>';
      x += a.width + 12;
      t = t.slice(key.length);
    }
    if (body)
      patch({
        effect: "Draw",
        customInk: true,
        w: (o.h * x) / 128,
        svg:
          '<svg viewBox="0 0 ' +
          x +
          ' 128" stroke="' +
          ink +
          '" stroke-width="4" fill="none">' +
          body +
          "</svg>",
      });
  }
  return (
    <details>
      <summary>Record your handwriting</summary>
      <p>
        Draw a letter, joined word or whole phrase in stroke order. Record each
        part before applying a style.
      </p>
      <input
        aria-label="Writing style"
        value={style}
        onChange={(e) => S(e.target.value)}
        list="styles"
      />
      <datalist id="styles">
        {Object.keys(bank).map((k) => (
          <option key={k}>{k}</option>
        ))}
      </datalist>
      <input
        placeholder="Sample text"
        value={name}
        onChange={(e) => N(e.target.value)}
      />
      <details>
        <summary>{alphabet} practice</summary>
        <select
          aria-label="Practice script"
          value={alphabet}
          onChange={(e) => {
            Alphabet(e.target.value);
            N("");
            set([]);
          }}
        >
          {Object.keys(guides).map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
        <p>
          Select a letter or digit. Draw it in your preferred order, then record
          the sample.
        </p>
        <div className="practice">
          {Array.from(guides[alphabet]).map((ch) => (
            <button
              key={ch}
              className={bank[style]?.[ch] ? "active" : ""}
              onClick={() => {
                N(ch);
                set([]);
              }}
            >
              {ch}
            </button>
          ))}
        </div>
      </details>
      <svg
        className="pad"
        viewBox="0 0 256 128"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          draw(e, true);
        }}
        onPointerMove={(e) => draw(e)}
      >
        {name && (
          <text
            x="125"
            y="96"
            fontSize="80"
            textAnchor="middle"
            fontFamily={
              alphabet === "Meetei Mayek"
                ? "Noto Sans Meetei Mayek"
                : o.font + ", sans-serif"
            }
            fill="#ececf0"
          >
            {name}
          </text>
        )}
        <path d="M0 96H256" stroke="#ccc" />
        {lines.map((l, i) => (
          <path
            key={i}
            d={"M" + smoothLine(l)}
            stroke={ink}
            strokeWidth="4"
            fill="none"
          />
        ))}
      </svg>
      <div className="row">
        <button onClick={() => set(lines.slice(0, -1))}>Undo</button>
        <button
          disabled={!word || !style || !lines.length}
          onClick={() => {
            let min = Infinity,
              max = -Infinity;
            for (const l of lines)
              for (const p of l) {
                if (p[0] < min) min = p[0];
                if (p[0] > max) max = p[0];
              }
            if (!Number.isFinite(min)) return;
            savePrefs({
              lettering: {
                ...bank,
                [style]: {
                  ...(Object.hasOwn(bank, style) ? bank[style] : {}),
                  [word]: {
                    min,
                    width: max - min,
                    lines: lines.map((l) =>
                      l.length === 1 ? [l[0], [l[0][0] + 1, l[0][1]]] : l,
                    ),
                  },
                },
              },
            });
            set([]);
            N("");
          }}
        >
          Record
        </button>
      </div>
      <button
        disabled={!bank[style]}
        onClick={() => {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(
            new Blob([JSON.stringify({ style, samples: bank[style] })]),
          );
          a.download = style + ".json";
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        }}
      >
        Export style
      </button>
      <label className="file">
        Import handwriting
        <input
          type="file"
          accept=".json"
          onChange={async (e) => {
            const f = e.target.files[0];
            if (!f) return;
            e.target.value = "";
            try {
              if (f.size > 4000000) throw Error("Maximum style size is 4 MB");
              const forbidden = (k) =>
                k === "__proto__" || k === "constructor" || k === "prototype";
              const parsed = JSON.parse(await f.text());
              const key = parsed?.style,
                samples = parsed?.samples;
              if (
                !key ||
                typeof key !== "string" ||
                forbidden(key) ||
                !samples ||
                typeof samples !== "object" ||
                Array.isArray(samples) ||
                !Object.keys(samples).length ||
                !Object.entries(samples).every(
                  ([k, v]) =>
                    k &&
                    !forbidden(k) &&
                    v &&
                    typeof v === "object" &&
                    !Array.isArray(v) &&
                    Number.isFinite(v.min) &&
                    Number.isFinite(v.width) &&
                    v.width >= 0 &&
                    Array.isArray(v.lines) &&
                    v.lines.length &&
                    v.lines.every(
                      (l) =>
                        Array.isArray(l) &&
                        l.length &&
                        l.every(
                          (p) =>
                            Array.isArray(p) &&
                            p.length === 2 &&
                            p.every(Number.isFinite),
                        ),
                    ),
                )
              )
                throw Error("Invalid handwriting style");
              savePrefs({
                lettering: {
                  ...bank,
                  [key]: {
                    ...(Object.hasOwn(bank, key) ? bank[key] : {}),
                    ...samples,
                  },
                },
              });
              S(key);
            } catch (err) {
              window.dispatchEvent(
                new CustomEvent("inktrail-notice", {
                  detail: err?.message || "Invalid handwriting style",
                }),
              );
            }
          }}
        />
      </label>
      <small>{Object.keys(bank[style] || {}).join(" · ")}</small>
      <button
        onClick={() => {
          try {
            write(o.text);
          } catch (err) {
            window.dispatchEvent(
              new CustomEvent("inktrail-notice", {
                detail: err?.message || String(err),
              }),
            );
          }
        }}
      >
        Apply handwriting
      </button>
    </details>
  );
}
const palettes = {
  Lagoon: ["#0e766b", "#183456"],
  Clay: ["#bc4a2d", "#472743"],
  Orchid: ["#7344ad", "#222046"],
  Forest: ["#326c37", "#653120"],
  Ocean: ["#1161ab", "#162336"],
};
export function storyLines(text) {
  return text.split(/(?:[.!?।。]+\s*|\n+)/u).flatMap((line) => {
    const out = [];
    let s = "";
    for (const word of line.trim().split(/\s+/)) {
      if (s && s.length + word.length > 39) {
        out.push(s);
        s = "";
      }
      s += (s ? " " : "") + word;
    }
    if (s) out.push(s);
    return out;
  });
}
export async function direct(
  text,
  catalog,
  palette,
  seconds,
  frame = "Wide",
  origin = 0,
  icons = [],
  lengths = [],
) {
  const lines = storyLines(text);
  if (!lines.length || lines.length > 120)
    throw Error("Use between 1 and 120 short lines.");
  const [width, height] =
    frame === "Wide"
      ? [1920, 1080]
      : frame === "Square"
        ? [1080, 1080]
        : [1080, 1920];
  const [accent, body] = palettes[palette] || palettes.Lagoon;
  const words = (s) =>
    s
      .toLowerCase()
      .match(/[\p{L}\p{N}]{3,}/gu)
      ?.filter(
        (w) =>
          ![
            "the",
            "our",
            "for",
            "with",
            "you",
            "and",
            "your",
            "this",
            "from",
            "are",
            "one",
            "how",
            "can",
            "into",
            "use",
          ].includes(w),
      ) || [];
  const rows = catalog.map((r) => ({ ...r, words: words(r.name) })),
    used = new Set();
  const ids = lines.map((s, i) => {
    if (icons[i]?.picked) return icons[i].picked;
    const wetland = [
      /lotus|water lily/i,
      /dragonfl/i,
      /small fish/i,
      /heron/i,
      /food chain/i,
      /wetland survey/i,
    ].findIndex((r) => r.test(s));
    if (wetland >= 0) return "valley-" + (48 + wetland);

    const local = [
      /loktak/i,
      /sangai/i,
      /ima keithel/i,
      /phanek/i,
      /bamboo houses/i,
      /print shop/i,
      /reading by the window/i,
      /workshop demonstration/i,
      /canoe practice/i,
      /market delivery/i,
    ].findIndex((re) => re.test(s));
    if (local >= 0) return "valley-" + local;

    const science = [
      /wind (farm|power|turbine)/i,
      /battery|store energy/i,
      /flower|petals/i,
      /honey bee|pollinat/i,
      /telescope|night sky/i,
      /planets|orbit/i,
    ].findIndex((re) => re.test(s));
    if (science >= 0) return "valley-" + (30 + science);
    if (icons[i]) return icons[i];
    const concepts = [
      [
        /doctor|clinic|health|अस्पताल|डॉक्टर|চিকিৎসা|صحة/i,
        "hospital doctor medicine",
      ],
      [
        /school|study|lesson|विद्यालय|शिक्षा|শিক্ষা|مدرسة/i,
        "teacher book classroom",
      ],
      [/money|profit|bank|पैसा|টাকা|مال/i, "coin chart bank"],
      [/ecology|forest|वन|पेड़|গাছ|شجرة/i, "tree leaf forest"],
      [/rain|river|water|पानी|জল|ماء/i, "water cloud drop"],
      [/travel|transport|यात्रा|ভ্রমণ|سفر/i, "car train plane"],
      [/software|internet|online|कंप्यूटर|কম্পিউটার/i, "computer laptop wifi"],
      [/press|printing|pressroom|छपाई/i, "printer book paper"],
    ];
    const w = words(
      s +
        " " +
        concepts
          .filter(([r]) => r.test(s))
          .map(([, v]) => v)
          .join(" "),
    );
    let score = 0,
      id = ["t-bulb", "t-search", "t-pencil", "t-circle-check"][i % 4];
    for (const r of rows) {
      if (used.has(r.id)) continue;
      const hits = r.words.filter((v) =>
        w.some((x) => x === v || x + "s" === v || x === v + "s"),
      ).length;
      const rank =
        hits * 10 + (r.style === "Sketch" ? 2 : 0) - r.words.length * 0.1;
      if (hits && rank > score) {
        score = rank;
        id = r.id;
      }
    }
    used.add(id);
    return id;
  });
  const svgs = await api.art(ids);
  const items = [];
  for (let i = 0; i < lines.length; i++) {
    const per = lengths[i] || seconds / lines.length,
      text = lines[i],
      scene = "Shot " + (i + 1),
      svg = svgs[i],
      g = parse(svg);
    const cam = { ...home, x: origin + i * 2300, y: (i % 2) * 320 };
    const compact = frame !== "Wide",
      side = i % 2 === 0 ? -1 : 1;
    const ratio = Math.min((compact ? 450 : 625) / g.w, 465 / g.h);
    const transition = i ? Math.min(0.6, per * 0.15) : 0,
      duration = per - transition;
    items.push(
      create(
        ids[i],
        {
          svg,
          scene,
          x: cam.x + (compact ? 0 : side * 530),
          y: cam.y + (compact ? -140 : 0),
          w: g.w * ratio,
          h: g.h * ratio,
          color: ids[i].startsWith("t-") ? accent : "",
          duration: duration * 0.36,
          pause: 0,
          transition,
          natural: true,
          bend: side * 7,
        },
        cam,
      ),
    );
    let caption = text;
    const split = compact ? 14 : 23;
    if (text.length > split) {
      let s = "",
        lines = [];
      for (const w of text.split(" ")) {
        if (s && s.length + w.length > split) {
          lines.push(s);
          s = "";
        }
        s += (s ? " " : "") + w;
      }
      lines.push(s);
      caption = lines.join("\n");
    }
    const font = "Pen Sans",
      data = label(caption, font);
    const h = Math.min(
      115 * caption.split("\n").length,
      compact ? 352 : 580,
      (compact ? (width / height) * 902 : 990) / data.ratio,
    );
    items.push(
      create(
        text,
        {
          scene,
          text: caption,
          font,
          svg: data.svg,
          x: cam.x - (compact ? 0 : side * 326),
          y: cam.y + (compact ? 237 : 0),
          w: data.ratio * h,
          h,
          color: body,
          transition: 0,
          duration: duration * 0.49,
          pause: duration * 0.15,
          keys: [{ f: 1, cam: { ...cam, zoom: 104 } }],
        },
        cam,
      ),
    );
  }
  return { name: lines[0].slice(0, 45), width, height, items };
}
export function Storyboard({
  actors = [],
  draft,
  p,
  catalog,
  change,
  view,
  work,
  busy,
}) {
  const [host, Host] = useState(""),
    [sync, Sync] = useState(false);
  const [natural, Natural] = useState(true),
    [subtitles, Subtitles] = useState(false);
  const [semantic, Semantic] = useState(false);
  const [palette, P] = useState("Lagoon"),
    [fit, F] = useState(true);
  const [review, Review] = useState(null),
    [shot, Shot] = useState(0);
  const match = semantic && review?.text === draft ? review : null;
  const examples = match?.rows[shot] || [];
  const catalogMap = useMemo(
    () => new Map(catalog.map((a) => [a.id, a.name])),
    [catalog],
  );
  const lines = useMemo(() => storyLines(draft), [draft]);
  const [thumbs, Thumbs] = useState({});
  React.useEffect(() => {
    let active = true;
    Thumbs({});
    if (examples.length)
      api
        .art(examples)
        .then((images) => {
          if (active)
            Thumbs(Object.fromEntries(examples.map((id, i) => [id, images[i]])));
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [match?.rows, shot]);
  const count = lines.length;
  return (
    <details className="director">
      <summary>Script to storyboard</summary>
      <label>
        Recurring presenter
        <select value={host} onChange={(e) => Host(e.target.value)}>
          <option value="">Artwork only</option>
          {actors.map((a, i) => (
            <option key={i} value={i}>
              {a.name}
            </option>
          ))}
        </select>
      </label>
      <small>Save a profile in Cast to include it across shots.</small>
      <label>
        <input
          type="checkbox"
          checked={sync}
          disabled={p.items.length > 0}
          onChange={(e) => Sync(e.target.checked)}
        />{" "}
        Follow script with timed camera
      </label>
      {(sync || p.items.length > 0) && (
        <small>
          {p.items.length > 0
            ? "Clear the board to use timed script camera."
            : "Replaces the independent camera track. Use on an empty board."}
        </small>
      )}

      <p>
        {count} shots ·{" "}
        {semantic ? "Offline semantic matching" : "Local keyword matching"},
        alternating camera positions and editable titles. Append to this
        project.
      </p>
      <label>
        <input
          type="checkbox"
          checked={semantic}
          onChange={(e) => Semantic(e.target.checked)}
        />
        Match scenes by meaning · English
      </label>
      {semantic && (
        <>
          <button
            disabled={busy || !count || count > 120}
            onClick={() =>
              work("Finding alternatives", async () => {
                const rows = (await api.offline("semantic", lines)).map((ids) =>
                  ids.slice(0, 6),
                );
                Shot(0);
                Review({ text: draft, rows, picks: {} });
              })
            }
          >
            Review artwork suggestions
          </button>
          {match && (
            <section className="choices11">
              <select
                aria-label="Review shot"
                value={shot}
                onChange={(e) => Shot(+e.target.value)}
              >
                {lines.map((s, i) => (
                  <option key={i} value={i}>
                    {i + 1}. {s.slice(0, 42)}
                  </option>
                ))}
              </select>
              <div>
                {examples.map((id) => (
                  <button
                    key={id}
                    title={catalogMap.get(id) || id}
                    aria-pressed={match.picks[shot] === id}
                    onClick={() =>
                      Review({
                        ...match,
                        picks: {
                          ...match.picks,
                          [shot]: match.picks[shot] === id ? null : id,
                        },
                      })
                    }
                  >
                    {thumbs[id] && (
                      <img
                        alt=""
                        src={
                          "data:image/svg+xml;charset=utf-8," +
                          encodeURIComponent(
                            thumbs[id].replace(
                              /^<svg(?![^>]*xmlns)/,
                              '<svg xmlns="http://www.w3.org/2000/svg"',
                            ),
                          )
                        }
                      />
                    )}
                  </button>
                ))}
              </div>
              <small>
                Select an illustration to use it in this shot. Click again for
                automatic matching.
              </small>
            </section>
          )}
        </>
      )}
      <select
        value={palette}
        aria-label="Brand palette"
        onChange={(e) => P(e.target.value)}
      >
        {Object.keys(palettes).map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
      <div className="row">
        {palettes[palette].map((c) => (
          <span key={c} style={{ background: c, padding: 8, color: "white" }}>
            {c}
          </span>
        ))}
      </div>
      <label>
        <input
          type="checkbox"
          checked={fit}
          onChange={(e) => F(e.target.checked)}
        />
        Fit to first voice on an empty board
      </label>
      <label>
        <input
          type="checkbox"
          checked={natural}
          onChange={(e) => Natural(e.target.checked)}
        />{" "}
        Pace shots by text and voice pauses
      </label>
      <label>
        <input
          type="checkbox"
          checked={subtitles}
          onChange={(e) => Subtitles(e.target.checked)}
        />{" "}
        Add timed script captions
      </label>
      {count > 120 && (
        <small role="alert">Shorten script to 120 shots or fewer.</small>
      )}
      <button
        className="primary"
        disabled={busy || !count || count > 120}
        onClick={() =>
          work("Matching artwork", async () => {
            if (sync && p.items.length)
              throw Error("Use timed script camera on an empty board.");
            const voice = channels(p).find((t) => t.role === "Voice");
            const duration =
              fit && voice && !p.items.length
                ? Math.max(0.5 * count, voice.length + voice.start)
                : count * 5;
            const origin = p.items.length
              ? Math.max(...p.items.map((o) => o.cam.x)) + 2300
              : view.x;
            const used = new Set();
            const picks = semantic
              ? (
                  match?.rows ||
                  (await api.offline("semantic", storyLines(draft)))
                ).map((ids, i) => {
                  if (match?.picks[i]) {
                    used.add(match.picks[i]);
                    return { picked: match.picks[i] };
                  }
                  const id = ids.find((id) => !used.has(id));
                  used.add(id);
                  return id;
                })
              : [];
            const lines = storyLines(draft);
            const lengths = natural
              ? shotLengths(
                  lines,
                  duration,
                  voice,
                  fit && voice && !p.items.length
                    ? buffers.get(voice.src)
                    : null,
                )
              : lines.map(() => duration / count);
            const next = await direct(
              draft,
              catalog,
              palette,
              duration,
              p.width < p.height
                ? "Tall"
                : p.width === p.height
                  ? "Square"
                  : "Wide",
              origin,
              picks,
              lengths,
            );
            const appended = [...p.items, ...next.items];
            const timeline = schedule(appended);
            const cameraCues = [],
              presenters = [];
            for (let i = 0; i < lines.length; i++) {
              const item = next.items[2 * i],
                s = timeline[p.items.length + 2 * i],
                end = timeline[p.items.length + 2 * i + 1].end;
              if (sync) {
                cameraCues.push({
                  time: s.draw,
                  cam: { ...item.cam },
                  bend: i % 2 ? 6 : -6,
                });
                cameraCues.push({
                  time: end,
                  cam: {
                    ...item.cam,
                    x: item.cam.x + (i % 2 ? 1 : -1) * 12,
                    zoom: 103,
                  },
                });
              }
              if (host !== "" && actors[host]) {
                const actor = { ...actors[host], sync: true };
                const h = p.width < p.height ? 165 : 210;
                const side = i % 2 ? 1 : -1;
                presenters.push(
                  create(
                    actor.name,
                    {
                      actor,
                      svg: rig.character(actor, actor.action),
                      scene: item.scene,
                      at: s.draw,
                      duration: end - s.draw,
                      pause: 0,
                      lane: 2,
                      hideAfter: true,
                      effect: "Instant",
                      x:
                        item.cam.x +
                        side * ((p.width / p.height) * 530 - h * 0.52),
                      y: item.cam.y + 518 - h / 2,
                      w: (h * 230) / 252,
                      h,
                    },
                    item.cam,
                  ),
                );
              }
            }
            const captions = lines.map((text, i) => ({
              text,
              start: timeline[p.items.length + i * 2].start,
              end: timeline[p.items.length + i * 2 + 1].end,
            }));
            change({
              items: [...appended, ...presenters],
              ...(sync ? { independentCamera: true, cameraCues } : {}),
              ...(subtitles
                ? {
                    captions: [...(p.captions || []), ...captions].sort(
                      (a, b) => a.start - b.start,
                    ),
                  }
                : {}),
            });
          })
        }
      >
        Build storyboard
      </button>
    </details>
  );
}
const lessons = [
  [
    "Plan an SVG drawing",
    "Select a drawing, open Edit drawing paths and choose Plan strokes. Compare the pen travel, adjust each stroke speed and review the drawing with Show through selected stroke. Apply paths commits the result.",
  ],
  [
    "Use several hands",
    "Set the board hand, select a drawing and open Hand for this drawing. Pin current hand captures the style. Change the board hand for the next drawing. Selecting Hidden on the board hides every hand.",
  ],
  [
    "Review a script",
    "In Script to storyboard, enable Match scenes by meaning, choose Review artwork suggestions and select a shot. A highlighted image overrides automatic matching. Editing the script resets these choices.",
  ],
  [
    "Move shots together",
    "Place the cursor inside a clip and open the editing desk. Linked ripple trim shortens the current clip and shifts later starts. Check any clips or sound spanning the cut.",
  ],
  [
    "Take a storyboard into another editor",
    "In Export, expand Slides and editable artwork and save the OTIO storyboard ZIP. Extract it before opening story.otio in a compatible editor. Keep the still images and audio in the same folder.",
  ],

  [
    "Program monitor",
    "In Workspace tools, open Program monitor for a separate preview. Double-click a selected text clip on the canvas to edit. Press Enter to finish or Escape to cancel.",
  ],
  [
    "Trim and recover",
    "Drag the edge of a timeline clip to adjust its duration. Hold Alt to bypass snapping. Export → Render queue keeps snapshots and verified frames until success or removal.",
  ],
  [
    "Search by meaning",
    "In Library, type an English phrase and choose Find related artwork. Studio can also use this local model to choose a drawing for each shot.",
  ],

  [
    "Start a project",
    "Use Project home to open a storyboard. Choose a length and a frame shape first. Press Ctrl+S to save a copy.",
  ],
  [
    "Move around",
    "Select an item to move it. Use Pan to travel around the board. Open Camera to record views. Set a key later in a drawing to move while the pen works.",
  ],
  [
    "Draw and write",
    "Use Pencil for smooth freehand paths. Open Stroke studio for pressure and shading. Choose a matching Noto font before tracing text. Record whole words for exact joins.",
  ],
  [
    "Direct characters",
    "In Cast, expand Skeleton and create a key at zero. Move the time slider and drag a wrist. Apply your changes. Choose a voice track for each speaker.",
  ],
  [
    "Narrate",
    "Record or import audio as Voice. Analyze lip sync. In Studio, generate editable captions or build shots from a draft script. Local suggestions need review.",
  ],
  [
    "Deliver",
    "Use MP4 for general sharing. Transparent WebM or PNG works for compositing. GIF has no audio. A scene range includes all layers over its time span. Keep InkTrail open until completion.",
  ],
  [
    "Backup and updates",
    "Recovery in Project home keeps recent versions. Save a separate file before upgrading. For offline updates, verify a new installer against its published SHA-256 on a connected device, transfer by USB, close InkTrail and run Setup.",
  ],
];
export function ControlRoom({ prefs, savePrefs, fonts, p, close, actions }) {
  const [q, Q] = useState(""),
    [info, I] = useState("");
  const [layoutName, LayoutName] = useState("");
  const profiles = prefs.workspaces || [];
  const layoutFields = [
    "theme",
    "mode",
    "layout",
    "Library",
    "Inspector",
    "uiSize",
    "resolution",
    "largeTiles",
    "rulers",
    "hoverPreview",
    "floatInspector",
    "rowHeight",
    "timelineHeight",
    "command",
    "keys",
    "safeZones",
    "flight",
  ];
  const missing = [
    ...new Set(
      p.items
        .filter((a) => a.text && !a.svg && !fonts.includes(a.font))
        .map((a) => a.font),
    ),
  ];
  const matchingActions = Object.entries(actions).filter(([name]) =>
    name.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div
      className="modal room"
      onMouseDown={(e) => {
        if (e.currentTarget === e.target) close();
      }}
    >
      <div
        className="hub"
        role="dialog"
        aria-modal="true"
        aria-label="Workspace settings"
      >
        <div className="row">
          <b>Workspace</b>
          <button className="leave" onClick={close}>
            Close
          </button>
        </div>
        <input
          autoFocus
          placeholder="Search commands and help"
          value={q}
          onChange={(e) => Q(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && matchingActions.length > 0) {
              e.preventDefault();
              close();
              matchingActions[0][1]();
            }
          }}
        />
        <div className="commands">
          {matchingActions.map(([name, fn]) => (
            <button
              key={name}
              onClick={() => {
                close();
                fn();
              }}
            >
              {name}
            </button>
          ))}
        </div>
        {q && (
          <button onClick={() => Q("")}>Clear search to show settings</button>
        )}
        {!q && (
          <>
            <Display {...{ prefs, savePrefs }} />
            <details>
              <summary>Saved workspaces · {profiles.length}</summary>
              <p>Save display, panel and shortcut preferences locally.</p>
              <div className="row">
                <input
                  aria-label="Workspace name"
                  placeholder="Name this layout"
                  value={layoutName}
                  maxLength={40}
                  onChange={(e) => LayoutName(e.target.value)}
                />
                <button
                  disabled={
                    !layoutName.trim() ||
                    profiles.some((x) => x.name === layoutName.trim())
                  }
                  onClick={() => {
                    savePrefs({
                      workspaces: [
                        ...profiles,
                        {
                          name: layoutName.trim(),
                          settings: Object.fromEntries(
                            layoutFields.map((k) => [k, prefs[k]]),
                          ),
                        },
                      ],
                    });
                    LayoutName("");
                  }}
                >
                  Save layout
                </button>
              </div>
              {profiles.map((x) => (
                <div className="row" key={x.name}>
                  <button
                    onClick={() =>
                      savePrefs(
                        Object.fromEntries(
                          layoutFields.map((k) => [k, x.settings[k]]),
                        ),
                      )
                    }
                  >
                    {x.name}
                  </button>
                  <button
                    title={"Delete layout " + x.name}
                    onClick={() =>
                      savePrefs({ workspaces: profiles.filter((y) => x !== y) })
                    }
                  >
                    ×
                  </button>
                </div>
              ))}
            </details>
            <label>
              Timeline height · {prefs.timelineHeight || 23}%
              <input
                type="range"
                min="12"
                max="45"
                value={prefs.timelineHeight || 23}
                onChange={(e) => savePrefs({ timelineHeight: +e.target.value })}
              />
            </label>
            <label>
              Video track height
              <select
                value={prefs.rowHeight || "Standard"}
                onChange={(e) => savePrefs({ rowHeight: e.target.value })}
              >
                <option>Compact</option>
                <option>Standard</option>
                <option>Large</option>
              </select>
            </label>
            <h2>Layout and shortcuts</h2>
            <div className="row">
              <label>
                Theme
                <select
                  value={prefs.theme || "Midnight"}
                  onChange={(e) => savePrefs({ theme: e.target.value })}
                >
                  <option>Midnight</option>
                  <option>High contrast</option>
                  <option>Daylight</option>
                </select>
              </label>
              <label>
                Workspace
                <select
                  value={prefs.layout || "Studio"}
                  onChange={(e) => savePrefs({ layout: e.target.value })}
                >
                  {["Quick Create", "Whiteboard", "Character", "Audio"].map(
                    (x) => (
                      <option key={x}>{x}</option>
                    ),
                  )}
                  <option>Studio</option>
                  <option>Beginner</option>
                  <option>Reversed</option>
                  <option>Canvas only</option>
                </select>
              </label>
              <label>
                Command key
                <select
                  value={prefs.command || "k"}
                  onChange={(e) => savePrefs({ command: e.target.value })}
                >
                  {["k", "j", "u", "b"].map((k) => (
                    <option key={k} value={k}>
                      Ctrl + {k.toUpperCase()}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="row">
              {["Library", "Inspector"].map((k, i) => (
                <label key={k}>
                  {k} width
                  <input
                    type="range"
                    min="220"
                    max="370"
                    value={prefs[k] || [275, 264][i]}
                    onChange={(e) => savePrefs({ [k]: +e.target.value })}
                  />
                </label>
              ))}
            </div>
            <p>
              F11 toggles fullscreen. Escape restores the Studio layout from
              Canvas only.
            </p>
            <details>
              <summary>Keyboard shortcuts</summary>
              <p>
                Ctrl+S save · Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y undo &amp; redo ·
                Ctrl+C / Ctrl+V copy &amp; paste · Ctrl+D duplicate · Ctrl+A
                select all · Ctrl+G / Ctrl+Shift+G group &amp; ungroup ·
                Delete / Backspace remove · Arrow keys nudge (Shift for larger
                step) · [ / ] lower or raise layer · Space tap play/pause, hold
                Space + drag to pan · Ctrl+0 reset view · Ctrl+1 fit board ·
                Ctrl+K workspace settings · Alt+1..9 switch panels.
              </p>
            </details>
            <button
              onClick={async () =>
                I(
                  (await api.displays()) > 1
                    ? "Window moved"
                    : "One display detected",
                )
              }
            >
              Move to next display
            </button>
            <button
              onClick={async () => {
                I("Checking pack…");
                try {
                  I(await api.modelPack());
                } catch (e) {
                  I(e.message);
                }
              }}
            >
              Import offline models
            </button>
            <button onClick={async () => I(await api.diagnostics())}>
              Run local checks
            </button>
            <p role="status">{info}</p>
            {missing.length > 0 && (
              <p>
                Check font availability or permissions for {missing.join(", ")}
              </p>
            )}
          </>
        )}
        <h2>Offline handbook</h2>
        {lessons
          .filter((l) => l.join(" ").toLowerCase().includes(q.toLowerCase()))
          .map(([title, copy]) => (
            <details key={title}>
              <summary>{title}</summary>
              <p>{copy}</p>
            </details>
          ))}
      </div>
    </div>
  );
}
