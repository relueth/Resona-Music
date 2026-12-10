import { NovelChapterContent, NovelWork } from '../types/novel';

/**
 * Persistent IndexedDB Offline Cache for Narou & Kakuyomu Novel Chapters.
 * Stores chapters locally so narration keeps playing smoothly in subways/tunnels/offline.
 */

const DB_NAME = 'super_music_novel_offline_v1';
const STORE_NAME = 'chapters';
const DB_VERSION = 1;

interface CachedChapterRecord {
  url: string;
  workId: string;
  chapter: NovelChapterContent;
  cachedAt: number;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'url' });
          store.createIndex('by_workId', 'workId', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

export async function getCachedChapter(url: string): Promise<NovelChapterContent | null> {
  const key = (url || '').trim();
  if (!key) return null;
  const db = await openOfflineDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        const rec = req.result as CachedChapterRecord | undefined;
        resolve(rec?.chapter || null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCachedChapter(workId: string, chapter: NovelChapterContent): Promise<void> {
  if (!chapter?.url) return;
  const db = await openOfflineDb();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record: CachedChapterRecord = {
        url: chapter.url.trim(),
        workId: workId || chapter.workId || 'unknown',
        chapter,
        cachedAt: Date.now(),
      };
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getCachedUrlsForWork(workId: string): Promise<Set<string>> {
  const result = new Set<string>();
  if (!workId) return result;
  const db = await openOfflineDb();
  if (!db) return result;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const index = store.index('by_workId');
      const req = index.getAll(IDBKeyRange.only(workId));
      req.onsuccess = () => {
        const items = (req.result || []) as CachedChapterRecord[];
        for (const item of items) {
          if (item?.url) result.add(item.url);
        }
        resolve(result);
      };
      req.onerror = () => resolve(result);
    } catch {
      resolve(result);
    }
  });
}

export async function clearCachedChaptersForWork(workId: string): Promise<void> {
  if (!workId) return;
  const db = await openOfflineDb();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const index = store.index('by_workId');
      const req = index.openKeyCursor(IDBKeyRange.only(workId));
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          store.delete(cursor.primaryKey);
          cursor.continue();
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Politely prefetch upcoming chapters sequentially into IndexedDB offline storage.
 * Skips already-cached chapters immediately and waits 350ms between network fetches.
 */
export async function prefetchNovelChapters(
  work: NovelWork,
  fromChapterIdx: number,
  count: number,
  fetchChapterFn: (chapterUrl: string, workId?: string) => Promise<NovelChapterContent>,
  onProgress?: (done: number, total: number) => void,
  signal?: AbortSignal
): Promise<{ saved: number; total: number }> {
  if (!work || !Array.isArray(work.chapters) || work.chapters.length === 0) {
    return { saved: 0, total: 0 };
  }

  const targets = work.chapters
    .filter((ch) => ch.index >= fromChapterIdx)
    .slice(0, Math.max(1, count));

  const total = targets.length;
  if (total === 0) return { saved: 0, total: 0 };

  let done = 0;
  let saved = 0;
  onProgress?.(0, total);

  for (const ch of targets) {
    if (signal?.aborted) break;
    try {
      const existing = await getCachedChapter(ch.url);
      if (existing) {
        saved++;
        done++;
        onProgress?.(done, total);
        continue;
      }

      const content = await fetchChapterFn(ch.url, work.id);
      if (content && content.paragraphs?.length > 0) {
        await saveCachedChapter(work.id, {
          ...content,
          workId: work.id,
          source: work.source,
          chapterIdx: ch.index,
          title: content.title || ch.title,
        });
        saved++;
      }
    } catch {
      // Skip individual failed chapter and continue prefetching others
    }
    done++;
    onProgress?.(done, total);

    if (done < total && !signal?.aborted) {
      await new Promise((r) => setTimeout(r, 350));
    }
  }

  return { saved, total };
}
