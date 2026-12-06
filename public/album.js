"use strict";
let archiveConnection;
function openPrints() {
  if (!archiveConnection)
    archiveConnection = new Promise((resolve, reject) => {
      const request = indexedDB.open("kanshan-photo-album", 1);
      request.onupgradeneeded = () =>
        request.result.createObjectStore("prints", { keyPath: "id" });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch((e) => {
      archiveConnection = null;
      throw e;
    });
  return archiveConnection;
}
async function printsStore(mode, perform) {
  const db = await openPrints();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("prints", mode);
    const req = perform(tx.objectStore("prints"));
    tx.oncomplete = () => resolve(req?.result);
    tx.onabort = () => reject(tx.error);
    tx.onerror = () => reject(tx.error);
  });
}
let migration;
async function migratePrints() {
  if (!migration)
    migration = (async () => {
      const old = load("prints");
      if (!old.length) return;
      await printsStore("readwrite", (store) => {
        for (const x of old)
          if (x?.id) {
            const check = store.getKey(x.id);
            check.onsuccess = () => {
              if (check.result === undefined) store.put(x);
            };
          }
      });
      localStorage.removeItem("kanshan-v1-prints");
    })().catch((e) => {
      migration = null;
      throw e;
    });
  return migration;
}
window.printAlbum = {
  async all() {
    await migratePrints();
    return (await printsStore("readonly", (s) => s.getAll())).sort((a, b) =>
      b.date.localeCompare(a.date),
    );
  },
  async keep(item) {
    await migratePrints();
    await printsStore("readwrite", (s) => s.put(item));
  },
  async remove(id) {
    await migratePrints();
    await printsStore("readwrite", (s) => s.delete(id));
  },
};
