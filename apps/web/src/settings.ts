import type { PracticeMode } from "@yalda/engine";
import type { Selection } from "./course";
import { isPracticeMode } from "./deck";

/**
 * Per-viewer settings, stored in the `metadata` store of the progress database next to the
 * device id and the reading bookmarks. The engine owns that database; opening it without a version
 * reuses whatever version exists, and only a brand-new database is created here with the same
 * stores the engine creates (`packages/engine/src/index.ts`, `openDatabase`).
 */
const databaseName = "yaldalang-progress";
const selectionKey = "settings:selection";
const practiceModeKey = "settings:practice-mode";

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

async function load(key: string): Promise<unknown> {
  const db = await open();
  try {
    return await request(db.transaction("metadata").objectStore("metadata").get(key));
  } finally {
    db.close();
  }
}

async function save(key: string, value: unknown): Promise<void> {
  const db = await open();
  try {
    const transaction = db.transaction("metadata", "readwrite");
    const done = new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
    });
    transaction.objectStore("metadata").put(value, key);
    await done;
  } finally {
    db.close();
  }
}

export const loadSelection = () => load(selectionKey) as Promise<Partial<Selection> | undefined>;

export const saveSelection = (selection: Selection) =>
  save(selectionKey, { language: selection.language, story: selection.story });

/** The practice mode last chosen in Flashcards; an unknown stored value reads as none. */
export const loadPracticeMode = async (): Promise<PracticeMode | undefined> => {
  const value = await load(practiceModeKey);
  return isPracticeMode(value) ? value : undefined;
};

export const savePracticeMode = (mode: PracticeMode) => save(practiceModeKey, mode);
