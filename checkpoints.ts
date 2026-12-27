// Only queued, immutable snapshots use this cache. A job never reuses another job's frame.
let opening;
function open() {
  return (opening ??= new Promise((ok, fail) => {
    const r = indexedDB.open("inktrail-queue", 2);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains("jobs"))
        db.createObjectStore("jobs", { keyPath: "id", autoIncrement: true });
      if (!db.objectStoreNames.contains("frames"))
        db.createObjectStore("frames");
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => {
      opening = null;
      fail(r.error);
    };
    r.onblocked = () => {
      opening = null;
      fail(Error("Queue database blocked"));
    };
  }));
}
async function access(fn, write = false) {
  const db = await open();
  return new Promise((ok, fail) => {
    const tx = db.transaction(
      ["jobs", "frames"],
      write ? "readwrite" : "readonly",
    );
    const r = fn(tx.objectStore("jobs"), tx.objectStore("frames"));
    tx.oncomplete = () => ok(r?.result);
    tx.onerror = () => fail(tx.error || Error("Database error"));
    tx.onabort = () => fail(tx.error || Error("Database aborted"));
  });
}
const range = (id) => IDBKeyRange.bound([id, 0], [id, Number.MAX_SAFE_INTEGER]);
export async function queue() {
  const rows = await access((j) => j.getAll());
  return rows.sort(
    (a, b) => (b.priority || 0) - (a.priority || 0) || a.id - b.id,
  );
}
export function enqueue(name, bytes) {
  return access(
    (j) => j.add({ name, bytes: new Blob([bytes]), stamp: "12.0.0" }),
    true,
  );
}
export function prioritize(job) {
  return access((j) => j.put({ ...job, priority: Date.now() }), true);
}
export function discard(id) {
  return access((j, f) => {
    f.delete(range(id));
    return j.delete(id);
  }, true);
}
export function count(id) {
  return access((j, f) => f.count(range(id)));
}
async function digest(bytes) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)).toHex();
}
export async function checkpoints(id, mb = 1024) {
  if (!id || !mb) return null;
  let cache = true;
  let jobBudget = mb * 1024 * 1024;
  let diskHeadroom = jobBudget;
  try {
    const est = await navigator.storage.estimate();
    const quota = Number.isFinite(est?.quota)
      ? est.quota
      : jobBudget + 256 * 1024 * 1024;
    const usage = Number.isFinite(est?.usage) ? est.usage : 0;
    diskHeadroom = Math.max(0, quota - usage - 256 * 1024 * 1024);
  } catch {
    diskHeadroom = jobBudget;
  }
  return {
    async read(i) {
      const value = await access((j, f) => f.get([id, i]));
      if (!value || value.version !== "12.0.0") return null;
      try {
        const bytes = new Uint8Array(await value.blob.arrayBuffer());
        if ((await digest(bytes)) !== value.hash) return null;
        jobBudget -= bytes.length;
        return bytes;
      } catch {
        return null;
      }
    },
    async write(i, bytes) {
      if (
        !cache ||
        jobBudget < bytes.length ||
        diskHeadroom < bytes.length
      )
        return false;
      const hash = await digest(bytes);
      try {
        await access(
          (j, f) =>
            f.put({ version: "12.0.0", hash, blob: new Blob([bytes]) }, [id, i]),
          true,
        );
        jobBudget -= bytes.length;
        diskHeadroom -= bytes.length;
        return true;
      } catch {
        cache = false;
        return false;
      }
    },
  };
}
