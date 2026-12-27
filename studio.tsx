import { slides, webBook, editorial } from "./delivery";
import { prepareGrips, loadGrip } from "./photo-grips";
import { voiceEdges } from "./fidelity";
import { CanvasCues } from "./direction";
import { monitor, InlineType } from "./workspace";
import { Desk, Mixer } from "./professional";
import { registerHand, pruneHands } from "./hands";
import { smoothLine, ControlRoom } from "./workbench";
import { Cast, StrokeEditor, Local, WaveEdit } from "./atelier";
import {
  Users,
  PanelsTopLeft,
  Sparkles,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  ScanLine,
  House,
  History,
  MousePointer2,
  Hand,
  Pencil,
  Type,
  Shapes,
  Library,
  Camera,
  Volume2,
  Play,
  Undo2,
  Redo2,
  Plus,
  Minus,
  Maximize,
  Trash2,
  Download,
  Save,
  FolderOpen,
  ImagePlus,
  Upload,
  Mic,
  Grid2x2,
  Square,
  Frame,
  FilePlus2,
} from "lucide-react";
import { storyboardPDF } from "./proof";
import { directorCamera } from "./motion";
import { Flight } from "./direction";
import { TracePanel } from "./trace";
import { channels } from "./audio";
import { recognize, saveSRT, parseSRT } from "./speech";
import {
  omegaPack,
  videos,
  loadVideo,
  syncVideos,
  releaseVideos,
} from "./interchange";
import React, {
  useState as state,
  useRef as ref,
  useEffect as effect,
  useLayoutEffect,
  useMemo,
} from "react";
import { createRoot } from "react-dom/client";
import {
  Stage,
  home,
  create,
  uid,
  clamp,
  label,
  schedule,
  ink,
  loadImage,
  pruneImages,
  parse,
} from "./engine";
import { audio, buffers, pruneAudio, read, decode, wav, mix } from "./audio";
import { scripts } from "./lettering";
import {
  blank,
  timecode,
  cuts,
  notify,
  announce,
  describe,
  isTextEntry,
  staggerPos,
  rectsIntersect,
  itemWorldBounds,
  nudgeItems,
  reorderZLayer,
  B,
  N,
  Select,
  thumb,
  ErrorBoundary,
  pack,
} from "./studio-ui";
import { loadBoard, drawFrames } from "./board-runtime";
import { LibraryPanel, Preview } from "./library-panel";
import { ProjectHub, AboutModal } from "./project-hub";
import { ExportModal } from "./export-modal";
import { InspectorPanel } from "./inspector-panel";
import { TimelineBar } from "./timeline-bar";

const api = window.ink;
window.addEventListener("unhandledrejection", (e) => {
  e.preventDefault();
  describe(e.reason);
});

function App() {
  const [singleWordByTrack, setSingleWordByTrack] = state({});
  const [notice, setNotice] = state("");
  const [announcement, setAnnouncement] = state("");
  const [marquee, setMarquee] = state(null);
  const marqueeRef = ref(null);
  const [spacePan, setSpacePan] = state(false);
  const [syncPlayRecord, setSyncPlayRecord] = state(true);
  const spaceHeldRef = ref(false);
  const spaceDownRef = ref(null);
  const silentPlayRef = ref(false);
  const clipboardRef = ref([]);
  const pasteCountRef = ref(0);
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
    const onAnnounce = (e) => setAnnouncement(String(e.detail || ""));
    window.addEventListener("inktrail-announce", onAnnounce);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("inktrail-notice", onNotice);
      window.removeEventListener("inktrail-announce", onAnnounce);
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
    plan = useMemo(() => schedule(items), [items]),
    audioChannels = useMemo(
      () => channels(p),
      [p.voice, p.music, p.sounds],
    ),
    total = useMemo(
      () =>
        Math.max(
          0,
          ...plan.map((s) => s.end),
          ...(p.captions || []).map((s) => s.end),
          ...audioChannels.map((a) => (a ? a.start + a.length : 0)),
        ),
      [plan, p.captions, audioChannels],
    ),
    cam = time == null ? view : directorCamera(p, time),
    cursor = time ?? plan[index]?.start ?? 0;
  const selected = useMemo(
    () =>
      items.filter(
        (a) =>
          a.id === sel ||
          multi.includes(a.id) ||
          (o?.group && a.group === o.group),
      ),
    [items, sel, multi, o],
  );
  const layers = useMemo(() => {
    const pos = new Map(items.map((x, idx) => [x, idx]));
    return [...items].sort(
      (a, b) =>
        (b.depth ?? b.lane ?? 0) - (a.depth ?? a.lane ?? 0) ||
        pos.get(b) - pos.get(a),
    );
  }, [items]);
  const scenes = useMemo(
    () => [...new Set(items.map((a) => a.scene || "Scene 1"))],
    [items],
  );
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
    change({ items: reorderZLayer(items, layers, a, d) });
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
      announce(reverse ? "Redid last change" : "Undid last change");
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
  const keyUpHandlerRef = ref(null);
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
      const count = selected.filter((v) => !v.locked).length;
      change({ items: items.filter((v) => !selected.includes(v) || v.locked) });
      Multi([]);
      S("");
      edit();
      if (count) announce("Deleted " + count + (count === 1 ? " item" : " items"));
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
      stop = silentPlayRef.current ? () => {} : mix(audio, p, time || 0);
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
      spaceHeldRef.current = false;
      setSpacePan(false);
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
      if (e.key === "Escape" && desk) {
        DeskOpen(false);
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
      if (e.ctrlKey && k === "c" && selected.length) {
        e.preventDefault();
        clipboardRef.current = selected.map((it) => structuredClone(it));
        pasteCountRef.current = 0;
        announce(
          "Copied " +
            selected.length +
            (selected.length === 1 ? " item" : " items"),
        );
        return;
      }
      if (e.ctrlKey && k === "v" && clipboardRef.current.length) {
        e.preventDefault();
        pasteItems();
        return;
      }
      if (e.ctrlKey && k === "a") {
        e.preventDefault();
        const all = items.filter((v) => !v.locked && !v.invisible);
        if (all.length) {
          S(all[0].id);
          Multi(all.slice(1).map((v) => v.id));
          announce("Selected " + all.length + " items");
        }
        return;
      }
      if (e.ctrlKey && k === "0") {
        e.preventDefault();
        edit();
        V(home);
        return;
      }
      if (e.ctrlKey && k === "1") {
        e.preventDefault();
        fit(items);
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
            announce("Ungrouped items");
          }
        } else if (selected.length >= 2) {
          applySelection({ group: uid() });
          announce("Grouped " + selected.length + " items");
        }
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        remove();
        return;
      }
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key) &&
        selected.length
      ) {
        e.preventDefault();
        const step = e.shiftKey ? (grid ? 40 : 10) : 1;
        const dx =
          e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy =
          e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        change(
          {
            items: nudgeItems(
              items,
              selected.map((v) => v.id),
              dx,
              dy,
            ),
          },
          true,
          "nudge:" + sel,
        );
        return;
      }
      if ((e.key === "[" || e.key === "]") && o) {
        e.preventDefault();
        moveLayer(o, e.key === "[" ? 1 : -1);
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
        if (!e.repeat) {
          spaceDownRef.current = { at: performance.now(), dragged: false };
          spaceHeldRef.current = true;
          setSpacePan(true);
        }
        return;
      }
      if (e.key === "Escape") {
        edit();
        T("Select");
      }
    }
    function keyUp(e) {
      if (e.code === "Space" && spaceHeldRef.current) {
        const dragged = spaceDownRef.current?.dragged;
        spaceHeldRef.current = false;
        spaceDownRef.current = null;
        setSpacePan(false);
        if (!dragged) toggle();
      }
    }
    keyHandlerRef.current = key;
    keyUpHandlerRef.current = keyUp;
  });
  effect(() => {
    const onKey = (e) => keyHandlerRef.current?.(e);
    const onKeyUp = (e) => keyUpHandlerRef.current?.(e);
    const onBlur = () => {
      spaceHeldRef.current = false;
      spaceDownRef.current = null;
      setSpacePan(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);
  async function cloneSelected(sourceItems, offset) {
    if (!sourceItems.length) return;
    const base = current.current;
    const groupMap = new Map();
    const copies = sourceItems.map((item) => {
      let group = item.group || null;
      if (group) {
        if (!groupMap.has(group)) groupMap.set(group, uid());
        group = groupMap.get(group);
      }
      return {
        ...structuredClone(item),
        id: uid(),
        group,
        x: item.x + offset,
        y: item.y + offset,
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
    return copies.length;
  }
  async function duplicate() {
    const count = await cloneSelected(selected, 45);
    if (count) announce("Duplicated " + count + (count === 1 ? " item" : " items"));
  }
  async function pasteItems() {
    pasteCountRef.current += 1;
    const count = await cloneSelected(
      clipboardRef.current,
      30 * pasteCountRef.current,
    );
    if (count) announce("Pasted " + count + (count === 1 ? " item" : " items"));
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
    const rect = holder.current.getBoundingClientRect();
    const sx = e.clientX - rect.left,
      sy = e.clientY - rect.top;
    let kind =
      e.target.dataset.action ||
      (spaceHeldRef.current
        ? "pan"
        : tool === "Pencil"
          ? "draw"
          : tool === "Pan" || e.button === 1
            ? "pan"
            : hit
              ? "move"
              : tool === "Select" && e.button === 0
                ? "marquee"
                : "pan");
    if (kind === "pan" && spaceDownRef.current)
      spaceDownRef.current.dragged = true;
    if (kind === "move") {
      if (e.shiftKey || e.ctrlKey) {
        choose(hit, true);
        return;
      }
      if (!selected.includes(hit)) choose(hit);
    }
    if ((kind === "size" || kind === "rotate") && o?.locked) return;
    gesture.current = {
      kind,
      x,
      y,
      sx,
      sy,
      extend: e.shiftKey || e.ctrlKey,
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
    if (g.kind === "marquee") {
      const rect = holder.current.getBoundingClientRect();
      const curSx = e.clientX - rect.left,
        curSy = e.clientY - rect.top;
      const nextBox = {
        x1: Math.min(g.sx, curSx),
        y1: Math.min(g.sy, curSy),
        x2: Math.max(g.sx, curSx),
        y2: Math.max(g.sy, curSy),
        wx1: Math.min(g.x, x),
        wy1: Math.min(g.y, y),
        wx2: Math.max(g.x, x),
        wy2: Math.max(g.y, y),
      };
      marqueeRef.current = nextBox;
      setMarquee(nextBox);
      return;
    }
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
    if (g?.kind === "marquee") {
      const box = marqueeRef.current;
      setMarquee(null);
      marqueeRef.current = null;
      if (!box || Math.hypot(box.x2 - box.x1, box.y2 - box.y1) < 4) {
        if (!g.extend) {
          S("");
          Multi([]);
        }
        return;
      }
      const hits = items
        .filter(
          (v) =>
            !v.locked &&
            !v.invisible &&
            rectsIntersect(itemWorldBounds(v), {
              x1: box.wx1,
              y1: box.wy1,
              x2: box.wx2,
              y2: box.wy2,
            }),
        )
        .map((v) => v.id);
      const ids = g.extend
        ? [...new Set([...selected.map((v) => v.id), ...hits])]
        : hits;
      if (ids.length) {
        S(ids[0]);
        Multi(ids.slice(1));
        A("Object");
        announce(
          "Selected " + ids.length + (ids.length === 1 ? " item" : " items"),
        );
      } else if (!g.extend) {
        S("");
        Multi([]);
      }
      return;
    }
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
      silentPlayRef.current = false;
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
        start = cursor;
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onerror = () => {
        cleanup();
        silentPlayRef.current = false;
        Y(false);
        W(false);
        rec.current = null;
        pendingAudio.current = false;
      };
      r.onstop = () => {
        cleanup();
        silentPlayRef.current = false;
        Y(false);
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
      if (syncPlayRecord && total > 0) {
        silentPlayRef.current = true;
        U(start < total ? start : 0);
        Y(true);
      }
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
              <label>
                <input
                  type="checkbox"
                  checked={syncPlayRecord}
                  disabled={!!waiting || recording}
                  onChange={(e) => setSyncPlayRecord(e.target.checked)}
                />{" "}
                Play board while recording
              </label>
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
                  spacePan || tool === "Pan"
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
                  {marquee && (
                    <rect
                      className="marqueeBox"
                      x={marquee.x1}
                      y={marquee.y1}
                      width={marquee.x2 - marquee.x1}
                      height={marquee.y2 - marquee.y1}
                    />
                  )}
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
        <InspectorPanel
          prefs={prefs}
          savePrefs={savePrefs}
          floatPos={floatPos}
          FloatPos={FloatPos}
          floatDrag={floatDrag}
          tab={tab}
          A={A}
          o={o}
          p={p}
          selected={selected}
          items={items}
          index={index}
          plan={plan}
          cam={cam}
          cursor={cursor}
          total={total}
          fonts={fonts}
          working={working}
          Working={Working}
          nodes={nodes}
          NodesOpen={NodesOpen}
          fraction={fraction}
          Fraction={Fraction}
          keyPos={keyPos}
          KeyPos={KeyPos}
          clipcam={clipcam}
          ClipCam={ClipCam}
          current={current}
          duplicate={duplicate}
          remove={remove}
          applySelection={applySelection}
          Multi={Multi}
          Paths={Paths}
          M={M}
          patch={patch}
          change={change}
          textData={textData}
          num={num}
          align={align}
          cameraNumber={cameraNumber}
          fit={fit}
          edit={edit}
          V={V}
          keyframe={keyframe}
          choose={choose}
        />
      </section>
      <TimelineBar
        hasModal={hasModal}
        lesson={lesson}
        Lesson={Lesson}
        o={o}
        p={p}
        items={items}
        plan={plan}
        cursor={cursor}
        total={total}
        play={play}
        toggle={toggle}
        seek={seek}
        hint={hint}
        Hint={Hint}
        scale={scale}
        Scale={Scale}
        desk={desk}
        DeskOpen={DeskOpen}
        recording={recording}
        waiting={waiting}
        M={M}
        record={record}
        prefs={prefs}
        track={track}
        A={A}
        choose={choose}
        change={change}
        patch={patch}
        Saved={Saved}
        V={V}
        scrollTimerRef={scrollTimerRef}
        audioChannels={audioChannels}
        updateTrack={updateTrack}
      />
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
        <ProjectHub
          hub={hub}
          setHub={Hub}
          library={library}
          opening={opening}
          setOpening={setOpening}
          fresh={fresh}
          open={open}
          guard={guard}
          replace={replace}
          current={current}
          p={p}
        />
      )}
      {about && (
        <AboutModal
          info={info}
          setInfo={setInfo}
          recording={recording}
          guard={guard}
          close={() => setAbout(false)}
        />
      )}
      {modal && (
        <ExportModal
          p={p}
          total={total}
          plan={plan}
          fonts={fonts}
          items={items}
          selected={selected}
          change={change}
          prefs={prefs}
          savePrefs={savePrefs}
          progress={progress}
          batchLabel={batchLabel}
          eta={eta}
          finishing={finishing}
          paused={paused}
          background={background}
          recording={recording}
          format={format}
          Format={Format}
          range={range}
          Range={Range}
          alpha={alpha}
          Alpha={Alpha}
          probe={probe}
          Probe={Probe}
          interval={interval}
          render={render}
          printShots={printShots}
          batch={batch}
          hold={hold}
          cancelExport={cancelExport}
          seek={seek}
          Saved={Saved}
          close={() => Z(false)}
        />
      )}
      <div className="srOnly" role="status" aria-live="polite">
        {announcement}
      </div>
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

