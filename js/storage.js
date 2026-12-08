let ready;

function open() {
  if (!ready) ready = new Promise((resolve, reject) => {
    const request = indexedDB.open("clueboard", 2);
    request.onupgradeneeded = event => {
      const db = request.result;
      if (event.oldVersion < 1) db.createObjectStore("cases", { keyPath: "id" });
      if (event.oldVersion < 2) {
        db.createObjectStore("images", { keyPath: "id" }).createIndex("caseId", "caseId");
      }
    };
    request.onerror = () => reject(request.error);
    let blocked = false;
    request.onblocked = () => {
      blocked = true;
      reject(new Error("Close other ClueBoard tabs and reload."));
    };
    request.onsuccess = () => {
      const database = request.result;
      if (blocked) { database.close(); return; }
      database.onversionchange = () => { database.close(); ready = undefined; };
      resolve(database);
    };
  }).catch(error => { ready = undefined; throw error; });
  return ready;
}

async function transaction(stores, mode, queue) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    tx.onabort = () => reject(tx.error || new Error("The save was interrupted."));
    try {
      const result = queue(tx);
      tx.oncomplete = () => resolve(typeof result === "function" ? result() : result?.result);
    } catch (error) {
      tx.abort();
      reject(error);
    }
  });
}

export const getCases = () => transaction(["cases"], "readonly", tx => tx.objectStore("cases").getAll());
export function putCase(record, { images = [], drop = [] } = {}) {
  const stores = images.length || drop.length ? ["cases", "images"] : ["cases"];
  return transaction(stores, "readwrite", tx => {
    if (stores.length > 1) {
      const imageStore = tx.objectStore("images");
      for (const id of drop) imageStore.delete(id);
      for (const image of images) imageStore.put(image);
    }
    return tx.objectStore("cases").put(record);
  });
}

export const readImage = id => transaction(["images"], "readonly", tx => tx.objectStore("images").get(id));

export function deleteCase(id) {
  return transaction(["cases", "images"], "readwrite", tx => {
    const images = tx.objectStore("images");
    const request = images.index("caseId").openKeyCursor(id);
    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) { images.delete(cursor.primaryKey); cursor.continue(); }
    };
    return tx.objectStore("cases").delete(id);
  });
}
