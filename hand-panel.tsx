import React, {
  useState as state,
  useRef as ref,
  useEffect as effect,
} from "react";
import { Check } from "lucide-react";
import { loadGrip, photos, variants } from "./photo-grips";
import { HandShelf, MarkerShelf } from "./figures";
import {
  drawHand,
  handTypes,
  tones,
  cuffs,
  polish,
  registerHand,
  grips,
  pens,
} from "./hands";
import { loadImage } from "./engine";
import { read } from "./audio";
import { N, Select } from "./studio-ui";

const api = window.ink;

export const HandPanel = React.memo(function HandPanel({
  p,
  change,
  prefs,
  savePrefs,
}) {
  const canvas = ref(null),
    [name, Name] = state("My hand");
  effect(() => {
    let alive = true;
    loadGrip(p.profile)
      .then(() => {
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
      })
      .catch(() => {});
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
});
