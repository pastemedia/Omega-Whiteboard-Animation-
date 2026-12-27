import { parse } from "./engine";
import { rig } from "./sketchbook.cjs";

// Use the original centre lines for both outlines and fills. Keeping the full
// polyline together avoids a seam at the elbow when the two widths overlap.
export function storyRig(svg: string, name: string) {
  const pivots = {},
    chains = {},
    sources = [];
  const { w, h, paths } = parse(svg, (el) => sources.push(el));
  const parts = paths.map(
    ({ d, fill, stroke, width, rule, opacity, layer }, i) => {
      const part = {
        d,
        fill,
        stroke,
        width,
        rule,
        opacity,
        layer,
        joint: "Fixed",
      };
      const el = sources[i];
      if (layer === "head_group") {
        const headGroup = el.closest("#head_group");
        const match = headGroup
          ?.getAttribute("transform")
          ?.match(/rotate\([^ ]+ ([^ ]+) ([^)]+)\)/);
        if (!match) throw Error("Incomplete Story cast head transform");
        pivots.Head = [+match[1], +match[2] + 44];
        part.joint = "Head";
      }
      const leg = layer === "legs";
      if (!leg && layer !== "arms" && layer !== "arms_back") return part;
      const group = el.closest("#" + layer);
      if (!group || !group.children.length || group.children.length % 2 !== 0)
        throw Error("Unexpected Story cast group");
      let branch = el;
      while (branch && branch.parentElement !== group)
        branch = branch.parentElement;
      if (!branch) throw Error("Unexpected Story cast hierarchy");
      const half = group.children.length / 2;
      const n = Array.from(group.children).indexOf(branch);
      const side = n < half ? "Left" : "Right",
        parent = leg ? "Hip" : "Shoulder",
        child = leg ? "Knee" : "Elbow";
      const base = side + parent,
        distal = side + child;
      if (n % half === 0) {
        const rawCoords = branch.getAttribute("d")?.match(/-?[\d.]+/g);
        const coords = rawCoords ? rawCoords.map(Number) : [];
        if (coords.length !== 6 || !coords.every(Number.isFinite))
          throw Error("Unexpected Story cast limb");
        pivots[base] = coords.slice(0, 2);
        pivots[distal] = coords.slice(2, 4);
        chains[base] = { side, parent, child, leg, end: coords.slice(4) };
      }
      part.joint = branch.localName === "g" ? distal : base;
      if (n % half < 2) part.chain = base;
      return part;
    },
  );
  if (Object.keys(chains).length !== 4 || !pivots.Head)
    throw Error("Incomplete Story cast rig");
  return {
    ...rig.profile(0),
    name,
    action: "Standing",
    sync: false,
    alive: false,
    mood: 0,
    endMood: -1,
    poses: [
      { at: 0, bones: {} },
      { at: 1, bones: {} },
    ],
    cutout: { w, h, parts, pivots, chains },
  };
}
export { rig };
