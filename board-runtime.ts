import { blank } from "./studio-ui";
import { unpackProject, videos, loadVideo, syncVideos } from "./interchange";
import { prepareGrips } from "./photo-grips";
import { registerHand } from "./hands";
import { home, loadImage, parse } from "./engine";
import { channels, decode } from "./audio";
import { checkpoints } from "./checkpoints";
import { directorCamera } from "./motion";

const api = window.ink;

export async function loadBoard(data, omega = false, mixOnly = false) {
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

export async function drawFrames(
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
