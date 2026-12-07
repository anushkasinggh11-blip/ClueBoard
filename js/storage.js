let ready;

function open() {
  if (!ready) ready = new Promise((resolve, reject) => {
    const request = indexedDB.open("clueboard", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("cases", { keyPath: "id" });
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
export const putCase = record => transaction(["cases"], "readwrite", tx => tx.objectStore("cases").put(record));
export const deleteCase = id => transaction(["cases"], "readwrite", tx => tx.objectStore("cases").delete(id));
