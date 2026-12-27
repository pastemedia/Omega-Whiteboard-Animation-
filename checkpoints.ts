// Only queued, immutable snapshots use this cache. A job never reuses another job's frame.
let opening;
function open() {
  return (opening ??= new Promise((ok, fail) => {
    const r = indexedDB.open("inktrail-queue", 2);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains("jobs"))
        db.createObjectStore("jobs", { keyPath: "id", autoIncrement: true });
      db.createObjectStore("frames");
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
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
    tx.onabort = () => fail(tx.error);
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
    (j) => j.add({ name, bytes: new Blob([bytes]), stamp: "10.0.0" }),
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
  const { quota, usage } = await navigator.storage.estimate();
  let remaining = Math.min(
    mb * 1024 * 1024,
    Math.max(0, quota - usage - 256 * 1024 * 1024),
  );
  return {
    async read(i) {
      const value = await access((j, f) => f.get([id, i]));
      if (!value || value.version !== "10.0.0") return null;
      try {
        const bytes = new Uint8Array(await value.blob.arrayBuffer());
        if ((await digest(bytes)) !== value.hash) return null;
        remaining -= bytes.length;
        return bytes;
      } catch {
        return null;
      }
    },
    async write(i, bytes) {
      if (!cache || remaining < bytes.length) return false;
      const hash = await digest(bytes);
      try {
        await access(
          (j, f) =>
            f.put({ version: "10.0.0", hash, blob: new Blob([bytes]) }, [id, i]),
          true,
        );
        remaining -= bytes.length;
        return true;
      } catch {
        cache = false;
        return false;
      }
    },
  };
}
