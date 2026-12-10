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
  name: string;
  type: string;
  blob: Blob;
  path?: string;
  lastModified?: number;
};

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

export async function saveImageSession(images: LocalImage[]) {
  const database = await openDatabase();

  if (!database) {
    return;
  }

  if (images.length === 0) {
    await clearStores(database);
    return;
  }

  if (images.length > MAX_STORED_IMAGES) {
    return;
  }

  try {
    const readTransaction = database.transaction(IMAGE_STORE, "readonly");
    const existingKeys = new Set(
      await requestResult(readTransaction.objectStore(IMAGE_STORE).getAllKeys()),
    );
    const imageIds = new Set(images.map((image) => image.id));
    const pending: StoredImageRecord[] = [];

    for (const image of images) {
      if (existingKeys.has(image.id)) {
        continue;
      }

      try {
        const response = await fetch(image.url);
        const blob = await response.blob();
        pending.push({
          id: image.id,
          name: image.name,
          type: blob.type || "application/octet-stream",
          lastModified: image.lastModified,
          blob,
        });
      } catch {
        // A single unreadable image should not block the rest of the session.
      }
    }

    const transaction = database.transaction([IMAGE_STORE, META_STORE], "readwrite");
    const imageStore = transaction.objectStore(IMAGE_STORE);
    const metaStore = transaction.objectStore(META_STORE);

    for (const key of existingKeys) {
      const keyString = String(key);

      if (!imageIds.has(keyString)) {
        imageStore.delete(key);
      }
    }

    for (const record of pending) {
      imageStore.put(record);
    }

    const storedIds = images
      .map((image) => image.id)
      .filter((id) => existingKeys.has(id) || pending.some((item) => item.id === id));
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
  } catch {
    // IndexedDB may be unavailable or out of quota; image import should still work.
  }
}

export async function loadImageSession(): Promise<{
  savedAt: number;
  images: RestoredSessionImage[];
} | null> {
  const database = await openDatabase();

  if (!database) {
    return null;
  }

  try {
    const metaTransaction = database.transaction(META_STORE, "readonly");
    const meta = await requestResult<StoredSessionMeta | undefined>(
      metaTransaction.objectStore(META_STORE).get(SESSION_KEY),
    );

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
          name: meta.names?.[id] ?? record.name,
          type: record.type,
          blob: record.blob,
          path: meta.paths?.[id],
          lastModified: meta.lastModified?.[id] ?? record.lastModified,
        });
      }
    }

    return images.length > 0 ? { savedAt: meta.savedAt, images } : null;
  } catch {
    return null;
  }
}

export async function clearImageSession() {
  const database = await openDatabase();

  if (database) {
    await clearStores(database);
  }
}
