import React, { useEffect, useRef } from "react";
import { drawHand, tones } from "./hands";
const sets = [
  ["Teacher", "Adult", 4, "Denim", "Marker", "Watch"],
  ["Designer", "Woman", 7, "Plum", "Pen", "Bangles"],
  ["Illustrator", "Long fingers", 2, "Cream", "Brush", "None"],
  ["Writer", "Precision", 10, "Forest", "Fountain", "Band"],
  ["Student", "Teen", 3, "Olive", "Pencil", "None"],
  ["Architect", "Broad palm", 6, "Stone", "Pen", "Watch"],
  ["Calligrapher", "Older woman", 8, "Maroon", "Brush", "Beads"],
  ["Mentor", "Older man", 5, "Ochre", "Marker", "Watch"],
  ["Cartoonist", "Compact", 1, "Apricot", "Pen", "Band"],
  ["Lecturer", "Wide knuckles", 9, "Black", "Chalk", "None"],
  ["Artist", "Fine liner", 0, "Denim", "Fountain", "Beads"],
  ["Pupil", "Child", 5, "Lime", "Pencil", "None"],
].map(([name, profile, i, sleeve, hand, accessory], j) => ({
  name,
  style: {
    profile,
    skin: tones[i],
    sleeve,
    hand,
    accessory,
    contact: true,
    gripBuild: "Standard",
    gripAngle: 0,
    handSize: 100,
    hold: "",
    flex: 1,
    stitch: ["Plain", "Woven", "Check", "Twin stripe"][j % 4],
  },
}));
import { photos, variants, loadGrip } from "./photo-grips";
const markerSets = [...photos, ...variants].map((profile) => ({
  name: profile,
  style: {
    profile,
    hand: "Marker",
    contact: true,
    gripBuild: "Standard",
    gripAngle: 0,
    handSize: 100,
  },
}));
export function MarkerShelf({ p, change }) {
  const [open, setOpen] = React.useState(false);
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Photographic markers · 12</summary>
      <small>
        Six original poses, then six adapted cutouts. Choose an unlettered
        cutout for left-handed writing.
      </small>
      {open && (
        <div className="hands9">
          {markerSets.map((entry) => (
            <Example
              key={entry.name}
              entry={entry}
              side={p.side}
              onPick={change}
            />
          ))}
        </div>
      )}
    </details>
  );
}
function Example({ entry, side, onPick }) {
  const canvas = useRef(null);
  useEffect(() => {
    let alive = true;
    loadGrip(entry.style.profile)
      .then(() => {
        if (!alive || !canvas.current) return;
        const c = canvas.current.getContext("2d");
        c.reset();
        c.fillStyle = entry.style.hand === "Chalk" ? "#285253" : "#f9f8f1";
        c.fillRect(0, 0, 240, 168);
        drawHand(
          c,
          side === "Left" ? 229 : 11,
          63,
          { ...entry.style, side, nails: "Natural" },
          markerSets.includes(entry) ? 0.6 : 0.85,
        );
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [side, entry]);
  return (
    <button
      onClick={() => onPick(entry.style)}
      title={"Apply " + entry.name + " hand"}
    >
      <canvas ref={canvas} width="240" height="168" />
      {entry.name}
    </button>
  );
}
export function HandShelf({ p, change }) {
  const [open, setOpen] = React.useState(false);
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Illustrated hand sets</summary>
      {open && (
        <div className="hands9">
          {sets.map((entry) => (
            <Example
              key={entry.name}
              entry={entry}
              side={p.side}
              onPick={(style) => change({ ...style, nails: "Natural" })}
            />
          ))}
        </div>
      )}
    </details>
  );
}
