import type { Selection } from "./course";

/**
 * Per-viewer settings, stored in the `metadata` store of the progress database next to the
 * device id and the reading bookmarks. The engine owns that database; opening it without a version
 * reuses whatever version exists, and only a brand-new database is created here with the same
 * stores the engine creates (`packages/engine/src/index.ts`, `openDatabase`).
 */
const databaseName = "yaldalang-progress";
const selectionKey = "settings:selection";

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function open(): Promise<IDBDatabase> {
  const req = indexedDB.open(databaseName);
  req.onupgradeneeded = () => {
    const db = req.result;
    if (!db.objectStoreNames.contains("events")) db.createObjectStore("events", { keyPath: "id" });
    if (!db.objectStoreNames.contains("metadata")) db.createObjectStore("metadata");
  };
  return request(req);
}

export async function loadSelection(): Promise<Partial<Selection> | undefined> {
  const db = await open();
  try {
    return await request(db.transaction("metadata").objectStore("metadata").get(selectionKey));
  } finally {
    db.close();
  }
}

export async function saveSelection(selection: Selection): Promise<void> {
  const db = await open();
  try {
    const transaction = db.transaction("metadata", "readwrite");
    const done = new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
    });
    transaction.objectStore("metadata").put({ language: selection.language, story: selection.story }, selectionKey);
    await done;
  } finally {
    db.close();
  }
}
