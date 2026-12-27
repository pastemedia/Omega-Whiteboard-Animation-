// Portable editorial storyboard. Round boundaries once, then subtract to avoid drift.
export function timeline(p, shots, seconds, hasSound) {
  const rate = p.fps,
    frames = (t) => Math.round(t * rate);
  const time = (value) => ({ OTIO_SCHEMA: "RationalTime.1", value, rate });
  const range = (n) => ({
    OTIO_SCHEMA: "TimeRange.1",
    start_time: time(0),
    duration: time(n),
  });
  const item = (type, name, source_range = null) => ({
    OTIO_SCHEMA: type,
    name,
    source_range,
    metadata: {},
    enabled: true,
    effects: [],
    markers: [],
  });
  const track = (kind) => ({ ...item("Track.1", kind), kind, children: [] });
  const clip = (name, file, n, metadata = {}) => ({
    ...item("Clip.2", name, range(n)),
    metadata,
    active_media_reference_key: "DEFAULT_MEDIA",
    media_references: {
      DEFAULT_MEDIA: {
        OTIO_SCHEMA: "ExternalReference.1",
        name: file,
        target_url: file,
        metadata: {},
        available_range: range(n),
      },
    },
  });
  const tracks = { ...item("Stack.1", "tracks"), children: [] };
  const ends = [];
  function lane(start) {
    let i = ends.findIndex((t) => t <= start);
    if (i < 0) {
      i = ends.length;
      ends.push(0);
      tracks.children.push(track("Video"));
    }
    const children = tracks.children[i].children;
    if (start > ends[i])
      children.push(item("Gap.1", "", range(start - ends[i])));
    return { i, children };
  }
  for (const s of shots) {
    const start = frames(s.start),
      end = frames(s.end);
    if (end <= start)
      throw Error("Increase shots shorter than one frame before OTIO export.");
    const { i, children } = lane(start);
    children.push(
      clip(s.scene || s.name, s.file, end - start, {
        InkTrail: {
          notes: s.words,
          captions: (p.captions || [])
            .filter((c) => c.start < s.end && c.end > s.start)
            .map((c) => c.text),
        },
      }),
    );
    ends[i] = end;
  }
  const length = frames(seconds);
  if (ends.length && Math.max(...ends) < length)
    tracks.children[0].children.push(
      item("Gap.1", "", range(length - ends[0])),
    );
  if (hasSound) {
    const audio = track("Audio");
    audio.children.push(clip("Stereo mix", "mix.wav", length));
    tracks.children.unshift(audio);
  }
  return {
    OTIO_SCHEMA: "Timeline.1",
    name: p.name,
    global_start_time: time(0),
    metadata: {},
    tracks,
  };
}

// Trim a segment without splitting media across the cut. Keep overlapping
// audio and caption spans intact. Never move an explicitly locked clip.
export function linkedTrim(p, plan, index, duration) {
  const old = p.items[index],
    boundary = plan[index].end,
    delta = duration - old.duration;
  if (old.locked || duration <= 0 || delta >= 0)
    throw Error("Choose a shorter duration on an unlocked clip.");
  const shift = (t) => (t >= boundary ? t + delta : t);
  const audio = (t) => (t ? { ...t, start: shift(t.start) } : t);
  const shifted = new Set();
  const prevEnd = new Map();
  const items = p.items.map((v, i) => {
    const lane = plan[i].lane;
    const prior = prevEnd.get(lane) ?? -Infinity;
    prevEnd.set(lane, Math.max(prior, plan[i].end));
    if (i === index) return { ...v, duration };
    if (v.locked && plan[i].start >= boundary)
      throw Error("Unlock later clips before a linked trim.");
    const firstLater = !shifted.has(lane) && plan[i].start >= boundary;
    if (plan[i].start >= boundary) shifted.add(lane);
    if (v.at != null) return { ...v, at: shift(v.at) };
    if (lane !== plan[index].lane && firstLater && lane !== 0) {
      const nextStart = shift(plan[i].start);
      if (nextStart < prior)
        throw Error(
          "An overlay clip would overlap an earlier clip on the same lane.",
        );
      return { ...v, at: nextStart };
    }
    return v;
  });
  const cameraCues = p.cameraCues?.map((c) => ({ ...c, time: shift(c.time) }));
  if (cameraCues?.some((c, i) => i && c.time <= cameraCues[i - 1].time))
    throw Error("A camera key would collide. Move it outside the trim first.");
  return {
    items,
    cameraCues,
    markers: p.markers?.map((m) => ({ ...m, at: shift(m.at) })),
    captions: p.captions?.map((c) =>
      c.start >= boundary
        ? { ...c, start: c.start + delta, end: c.end + delta }
        : c,
    ),
    voice: audio(p.voice),
    music: audio(p.music),
    sounds: p.sounds?.map(audio),
  };
}
