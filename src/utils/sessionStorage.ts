import type { QueueItem } from '../types/print';

export interface SessionSnapshot {
  id: 'current';
  queue: QueueItem[];
  selectedId: string | null;
  lastPrintedItems: QueueItem[];
  savedAt: number;
}

const DB_NAME = 'alg-print-workspace';
const DB_VERSION = 1;
const STORE_NAME = 'session';
const SNAPSHOT_KEY = 'current';

function openSessionDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Unable to open session database'));
    request.onblocked = () => reject(new Error('Session database is blocked'));
  });
}

function waitForTransaction(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error('Session storage transaction failed'));
    tx.onabort = () =>
      reject(tx.error ?? new Error('Session storage transaction aborted'));
  });
}

export async function loadSessionSnapshot(): Promise<SessionSnapshot | null> {
  let db: IDBDatabase | null = null;
  try {
    db = await openSessionDb();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).get(SNAPSHOT_KEY);
    const result = await new Promise<SessionSnapshot | undefined>(
      (resolve, reject) => {
        request.onsuccess = () =>
          resolve(request.result as SessionSnapshot | undefined);
        request.onerror = () =>
          reject(request.error ?? new Error('Unable to read saved session'));
      }
    );
    await waitForTransaction(tx);
    if (!result || !Array.isArray(result.queue)) return null;
    return {
      ...result,
      selectedId:
        typeof result.selectedId === 'string' ? result.selectedId : null,
      lastPrintedItems: Array.isArray(result.lastPrintedItems)
        ? result.lastPrintedItems
        : [],
    };
  } catch {
    return null;
  } finally {
    db?.close();
  }
}

export async function saveSessionSnapshot(
  queue: QueueItem[],
  selectedId: string | null,
  lastPrintedItems: QueueItem[]
): Promise<boolean> {
  let db: IDBDatabase | null = null;
  try {
    db = await openSessionDb();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const snapshot: SessionSnapshot = {
      id: SNAPSHOT_KEY,
      queue,
      selectedId,
      lastPrintedItems,
      savedAt: Date.now(),
    };
    tx.objectStore(STORE_NAME).put(snapshot);
    await waitForTransaction(tx);
    return true;
  } catch {
    return false;
  } finally {
    db?.close();
  }
}

export async function clearSessionSnapshot(): Promise<void> {
  let db: IDBDatabase | null = null;
  try {
    db = await openSessionDb();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(SNAPSHOT_KEY);
    await waitForTransaction(tx);
  } catch {
    // Ignore unavailable/disabled storage.
  } finally {
    db?.close();
  }
}