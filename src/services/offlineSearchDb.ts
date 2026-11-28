import type { CachedDestinationSearch } from '../types/transit.ts';

const DB_NAME = 'smart_stop_guardian_offline_v1';
const DB_VERSION = 1;
const STORE_RECENT_SEARCHES = 'recent_searches';
const MAX_CACHED_SEARCHES = 12;

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && 'indexedDB' in window;
}

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_RECENT_SEARCHES)) {
        const store = db.createObjectStore(STORE_RECENT_SEARCHES, { keyPath: 'id' });
        store.createIndex('by_searchedAt', 'searchedAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function buildSearchCacheId(entry: Pick<CachedDestinationSearch, 'query' | 'destinationStop'>): string {
  if (entry.destinationStop) {
    return `stop:${entry.destinationStop.id}`;
  }
  const normalized = entry.query.trim().toLowerCase().replace(/\s+/g, ' ');
  return `query:${normalized || 'unknown'}`;
}

export async function loadRecentDestinationSearches(
  limit = 8
): Promise<CachedDestinationSearch[]> {
  if (!isIndexedDbAvailable()) return [];

  let db: IDBDatabase | null = null;
  try {
    db = await openOfflineDb();
    return await new Promise<CachedDestinationSearch[]>((resolve, reject) => {
      const tx = db!.transaction(STORE_RECENT_SEARCHES, 'readonly');
      const store = tx.objectStore(STORE_RECENT_SEARCHES);
      const req = store.getAll();

      req.onsuccess = () => {
        const items = Array.isArray(req.result)
          ? (req.result as CachedDestinationSearch[])
          : [];
        items.sort(
          (a, b) => new Date(b.searchedAt).getTime() - new Date(a.searchedAt).getTime()
        );
        resolve(items.slice(0, limit));
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to read recent searches'));
    });
  } catch {
    return [];
  } finally {
    db?.close();
  }
}

export async function saveRecentDestinationSearch(
  input: Omit<CachedDestinationSearch, 'id' | 'searchedAt'>,
  limit = 8
): Promise<CachedDestinationSearch[]> {
  if (!isIndexedDbAvailable()) return [];

  const record: CachedDestinationSearch = {
    ...input,
    id: buildSearchCacheId(input),
    searchedAt: new Date().toISOString(),
  };

  let db: IDBDatabase | null = null;
  try {
    db = await openOfflineDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_RECENT_SEARCHES, 'readwrite');
      const store = tx.objectStore(STORE_RECENT_SEARCHES);
      store.put(record);

      const getAllReq = store.getAll();
      getAllReq.onsuccess = () => {
        const all = Array.isArray(getAllReq.result)
          ? (getAllReq.result as CachedDestinationSearch[])
          : [];
        if (all.length > MAX_CACHED_SEARCHES) {
          all.sort(
            (a, b) => new Date(b.searchedAt).getTime() - new Date(a.searchedAt).getTime()
          );
          const stale = all.slice(MAX_CACHED_SEARCHES);
          for (const item of stale) {
            store.delete(item.id);
          }
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to cache search in IndexedDB'));
    });
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  } finally {
    db?.close();
  }

  return loadRecentDestinationSearches(limit);
}

export async function removeRecentDestinationSearch(
  id: string,
  limit = 8
): Promise<CachedDestinationSearch[]> {
  if (!isIndexedDbAvailable()) return [];

  let db: IDBDatabase | null = null;
  try {
    db = await openOfflineDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_RECENT_SEARCHES, 'readwrite');
      const store = tx.objectStore(STORE_RECENT_SEARCHES);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to delete cached search'));
    });
  } catch {
    // ignore
  } finally {
    db?.close();
  }

  return loadRecentDestinationSearches(limit);
}

export async function clearRecentDestinationSearches(): Promise<CachedDestinationSearch[]> {
  if (!isIndexedDbAvailable()) return [];

  let db: IDBDatabase | null = null;
  try {
    db = await openOfflineDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_RECENT_SEARCHES, 'readwrite');
      const store = tx.objectStore(STORE_RECENT_SEARCHES);
      store.clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to clear cached searches'));
    });
  } catch {
    // ignore
  } finally {
    db?.close();
  }

  return [];
}
