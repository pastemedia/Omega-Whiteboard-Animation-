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
function Example({ entry, side, onPick }) {
  const canvas = useRef(null);
  useEffect(() => {
    const c = canvas.current.getContext("2d");
    c.reset();
    c.fillStyle = entry.style.hand === "Chalk" ? "#285253" : "#f9f8f1";
    c.fillRect(0, 0, 240, 168);
    drawHand(
      c,
      side === "Left" ? 229 : 11,
      63,
      { ...entry.style, side, nails: "Natural" },
      0.85,
    );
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
  return (
    <details>
      <summary>Illustrated hand sets</summary>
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
    </details>
  );
}
