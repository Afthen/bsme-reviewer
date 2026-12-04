/**
 * src/mcq/custom_store.js
 * IndexedDB persistence for user-uploaded custom MCQ sets (.json and .zip).
 */

const DB_NAME = "bsme_mcq_custom_v1";
const STORE_NAME = "sets";

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function listCustomManifests() {
  if (typeof indexedDB === "undefined") return [];
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      const rows = req.result || [];
      resolve(rows.map(({ id, title, subject, category, count, isCustom }) => ({
        id, title, subject, category, count, isCustom: !!isCustom
      })));
    };
    req.onerror = () => reject(req.error);
  });
}

export async function loadCustomSet(id) {
  if (typeof indexedDB === "undefined") return null;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteCustomSet(id) {
  if (typeof indexedDB === "undefined") return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveCustomSetFromFile(file) {
  const lower = file.name.toLowerCase();
  let setObj;

  if (lower.endsWith(".json")) {
    const parsed = JSON.parse(await file.text());
    setObj = normalizeParsedSet(parsed, file.name);
  } else if (lower.endsWith(".zip")) {
    const files = await parseZipArchive(await file.arrayBuffer());
    const jsonEntry = Array.from(files.entries()).find(([p]) => p.toLowerCase().endsWith(".json"));
    if (!jsonEntry) throw new Error("ZIP archive does not contain a .json file.");

    const [jsonPath, jsonBytes] = jsonEntry;
    const jsonDir = jsonPath.includes("/") ? jsonPath.slice(0, jsonPath.lastIndexOf("/") + 1) : "";
    const parsed = JSON.parse(new TextDecoder("utf-8").decode(jsonBytes));

    const dataUrlCache = new Map();
    const resolveAsset = (imgPath) => {
      if (!imgPath || /^(https?:|data:image\/)/i.test(imgPath)) return imgPath;
      const clean = imgPath.replace(/^\.\//, "");
      const candidates = [jsonDir + clean, clean];
      let matched = candidates.find(c => files.has(c));
      if (!matched) {
        const base = clean.split("/").pop();
        matched = Array.from(files.keys()).find(k => k.split("/").pop() === base);
      }
      if (!matched) return imgPath;
      if (!dataUrlCache.has(matched)) {
        dataUrlCache.set(matched, bytesToDataUrl(files.get(matched), matched));
      }
      return dataUrlCache.get(matched);
    };

    setObj = normalizeParsedSet(parsed, file.name, resolveAsset);
  } else {
    throw new Error("Please select a .json or .zip file.");
  }

  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(setObj);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return setObj;
}
