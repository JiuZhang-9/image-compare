import type { LocalImage } from "@/types";

const DB_NAME = "image-compare-session";
const DB_VERSION = 1;
const IMAGE_STORE = "images";
const META_STORE = "meta";
const SESSION_KEY = "session";
const MAX_STORED_IMAGES = 100;

type StoredImageRecord = {
  id: string;
  name: string;
  type: string;
  lastModified?: number;
  blob: Blob;
};

type StoredSessionMeta = {
  key: string;
  ids: string[];
  paths?: Record<string, string>;
  names?: Record<string, string>;
  lastModified?: Record<string, number>;
  savedAt: number;
};

export type RestoredSessionImage = {
  id: string;
  name: string;
  type: string;
  blob: Blob;
  path?: string;
  lastModified?: number;
};

export type SessionSummary = {
  savedAt: number;
  count: number;
};

// Avoid a full getAllKeys() round-trip on every autosave; the cache is rebuilt
// lazily on the first save of each process and kept in sync with our writes.
let knownImageKeys: Set<string> | null = null;

function openDatabase() {
  if (typeof indexedDB === "undefined") {
    return Promise.resolve<IDBDatabase | null>(null);
  }

  return new Promise<IDBDatabase | null>((resolve) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;

      if (!database.objectStoreNames.contains(IMAGE_STORE)) {
        database.createObjectStore(IMAGE_STORE, { keyPath: "id" });
      }

      if (!database.objectStoreNames.contains(META_STORE)) {
        database.createObjectStore(META_STORE, { keyPath: "key" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

function requestResult<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readMeta(database: IDBDatabase) {
  const metaTransaction = database.transaction(META_STORE, "readonly");
  return requestResult<StoredSessionMeta | undefined>(
    metaTransaction.objectStore(META_STORE).get(SESSION_KEY),
  );
}

async function clearStores(database: IDBDatabase) {
  const transaction = database.transaction([IMAGE_STORE, META_STORE], "readwrite");
  transaction.objectStore(IMAGE_STORE).clear();
  transaction.objectStore(META_STORE).clear();

  await new Promise<void>((resolve) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => resolve();
    transaction.onabort = () => resolve();
  });
}

function toBlob(image: LocalImage) {
  if (image.sourceFile) {
    return Promise.resolve(image.sourceFile);
  }

  return fetch(image.url)
    .then((response) => response.blob())
    .catch(() => null);
}

let saveChain: Promise<void> = Promise.resolve();

export function saveImageSession(images: LocalImage[]) {
  saveChain = saveChain.then(() => saveImageSessionNow(images)).catch(() => undefined);
  return saveChain;
}

async function saveImageSessionNow(images: LocalImage[]) {
  const database = await openDatabase();

  if (!database) {
    return;
  }

  if (images.length === 0) {
    await clearStores(database);
    knownImageKeys = new Set();
    return;
  }

  if (images.length > MAX_STORED_IMAGES) {
    return;
  }

  try {
    if (!knownImageKeys) {
      const readTransaction = database.transaction(IMAGE_STORE, "readonly");
      const keys = await requestResult(
        readTransaction.objectStore(IMAGE_STORE).getAllKeys(),
      );
      knownImageKeys = new Set(keys.map(String));
    }

    const existingKeys = knownImageKeys;
    const imageIds = new Set(images.map((image) => image.id));
    const pending: StoredImageRecord[] = [];

    for (const image of images) {
      if (existingKeys.has(image.id)) {
        continue;
      }

      const blob = await toBlob(image);

      if (!blob) {
        continue;
      }

      pending.push({
        id: image.id,
        name: image.name,
        type: blob.type || "application/octet-stream",
        lastModified: image.lastModified,
        blob,
      });
    }

    const transaction = database.transaction([IMAGE_STORE, META_STORE], "readwrite");
    const imageStore = transaction.objectStore(IMAGE_STORE);
    const metaStore = transaction.objectStore(META_STORE);
    const removedKeys: string[] = [];

    for (const key of existingKeys) {
      if (!imageIds.has(key)) {
        imageStore.delete(key);
        removedKeys.push(key);
      }
    }

    for (const record of pending) {
      imageStore.put(record);
    }

    const pendingIds = new Set(pending.map((record) => record.id));
    const storedIds = images
      .map((image) => image.id)
      .filter((id) => existingKeys.has(id) || pendingIds.has(id));
    const paths = Object.fromEntries(
      images
        .filter((image) => Boolean(image.path))
        .map((image) => [image.id, image.path as string]),
    );
    const names = Object.fromEntries(images.map((image) => [image.id, image.name]));
    const lastModified = Object.fromEntries(
      images
        .filter((image) => typeof image.lastModified === "number")
        .map((image) => [image.id, image.lastModified as number]),
    );
    const meta: StoredSessionMeta = {
      key: SESSION_KEY,
      ids: storedIds,
      paths,
      names,
      lastModified,
      savedAt: Date.now(),
    };
    metaStore.put(meta);

    await new Promise<void>((resolve) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => resolve();
      transaction.onabort = () => resolve();
    });

    for (const key of removedKeys) {
      existingKeys.delete(key);
    }

    for (const id of pendingIds) {
      existingKeys.add(id);
    }
  } catch {
    // IndexedDB may be unavailable or out of quota; image import should still work.
  }
}

/**
 * Reads only the tiny session metadata so startup does not stream hundreds of
 * megabytes of image blobs before the user decides whether to restore.
 */
export async function loadImageSessionSummary(): Promise<SessionSummary | null> {
  const database = await openDatabase();

  if (!database) {
    return null;
  }

  try {
    const meta = await readMeta(database);

    if (!meta || !Array.isArray(meta.ids) || meta.ids.length === 0) {
      return null;
    }

    knownImageKeys = new Set(meta.ids.map(String));
    return { savedAt: meta.savedAt, count: meta.ids.length };
  } catch {
    return null;
  }
}

export async function loadImageSessionImages(): Promise<RestoredSessionImage[] | null> {
  const database = await openDatabase();

  if (!database) {
    return null;
  }

  try {
    const meta = await readMeta(database);

    if (!meta || !Array.isArray(meta.ids) || meta.ids.length === 0) {
      return null;
    }

    const imageTransaction = database.transaction(IMAGE_STORE, "readonly");
    const imageStore = imageTransaction.objectStore(IMAGE_STORE);
    const images: RestoredSessionImage[] = [];

    for (const id of meta.ids) {
      const record = await requestResult<StoredImageRecord | undefined>(
        imageStore.get(id),
      );

      if (record?.blob) {
        images.push({
          id,
          name: meta.names?.[id] ?? record.name,
          type: record.type,
          blob: record.blob,
          path: meta.paths?.[id],
          lastModified: meta.lastModified?.[id] ?? record.lastModified,
        });
      }
    }

    knownImageKeys = new Set(meta.ids.map(String));
    return images.length > 0 ? images : null;
  } catch {
    return null;
  }
}

export async function clearImageSession() {
  const database = await openDatabase();
  knownImageKeys = new Set();

  if (database) {
    await clearStores(database);
  }
}
