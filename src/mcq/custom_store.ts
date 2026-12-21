/**
 * IndexedDB access for legacy locally stored MCQ sets.
 */
import type { CustomMcqManifest, McqSet } from "./mcq_types.js";

const DB_NAME = "bsme_mcq_custom_v1";
const STORE_NAME = "sets";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open the custom MCQ database."));
  });
}

export async function listCustomManifests(): Promise<CustomMcqManifest[]> {
  if (typeof indexedDB === "undefined") return [];
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      const rows = (req.result || []) as Array<Partial<CustomMcqManifest>>;
      const manifests = rows.map((row): CustomMcqManifest => {
        const manifest: CustomMcqManifest = {
          id: typeof row.id === "string" ? row.id : "",
          title: typeof row.title === "string" ? row.title : "",
          count: typeof row.count === "number" && Number.isFinite(row.count) ? row.count : 0,
          isCustom: Boolean(row.isCustom)
        };
        if (typeof row.subject === "string") manifest.subject = row.subject;
        if (typeof row.category === "string") manifest.category = row.category;
        return manifest;
      });
      resolve(manifests);
    };
    req.onerror = () => reject(req.error ?? new Error("Failed to list custom MCQ sets."));
  });
}

export async function loadCustomSet(id: string): Promise<McqSet | null> {
  if (typeof indexedDB === "undefined") return null;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => resolve((req.result as McqSet | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error("Failed to load custom MCQ set."));
  });
}

export async function deleteCustomSet(id: string): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Failed to delete custom MCQ set."));
  });
}
