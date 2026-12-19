import { NovelChapterContent, NovelWork } from '../types/novel';
import { getCachedChapter, saveCachedChapter } from './novelOfflineCache';

const workCache = new Map<string, NovelWork>();
const chapterCache = new Map<string, NovelChapterContent>();

export type NovelSearchSource = 'all' | 'narou' | 'kakuyomu' | 'alphapolis' | 'estar';

export async function searchNovels(
  query: string,
  source: NovelSearchSource = 'all'
): Promise<NovelWork[]> {
  const res = await fetch(
    `/api/novel/search?q=${encodeURIComponent(query)}&source=${encodeURIComponent(source)}`,
    { signal: AbortSignal.timeout(10000) }
  );
  if (!res.ok) throw new Error('小説の検索に失敗しました');
  const data = await res.json();
  return Array.isArray(data.results) ? data.results : [];
}

export async function fetchNovelWork(urlOrCode: string, page = 1): Promise<NovelWork> {
  const key = `${urlOrCode.trim()}__p${page}`;
  if (workCache.has(key)) {
    return workCache.get(key)!;
  }

  const res = await fetch(
    `/api/novel/work?url=${encodeURIComponent(urlOrCode.trim())}&page=${page}`,
    { signal: AbortSignal.timeout(10000) }
  );
  const data = await res.json();
  if (!res.ok || data.error || !data.work) {
    throw new Error(data.error || '作品の読み込みに失敗しました');
  }
  if (workCache.size > 20) {
    const first = workCache.keys().next().value;
    if (first) workCache.delete(first);
  }
  workCache.set(key, data.work);
  return data.work;
}

export async function fetchNovelChapter(
  chapterUrl: string,
  workId?: string
): Promise<NovelChapterContent> {
  const key = chapterUrl.trim();
  if (chapterCache.has(key)) {
    return chapterCache.get(key)!;
  }

  // 1. Offline-first IndexedDB lookup (instant playback even in tunnels/subways)
  const offlineHit = await getCachedChapter(key);
  if (offlineHit) {
    if (chapterCache.size > 30) {
      const first = chapterCache.keys().next().value;
      if (first) chapterCache.delete(first);
    }
    chapterCache.set(key, offlineHit);
    return offlineHit;
  }

  // 2. Network fetch + persist to IndexedDB for offline reuse
  const res = await fetch(`/api/novel/chapter?url=${encodeURIComponent(key)}`, {
    signal: AbortSignal.timeout(10000),
  });
  const data = await res.json();
  if (!res.ok || data.error || !data.chapter) {
    throw new Error(data.error || '本文の取得に失敗しました');
  }
  const chapter: NovelChapterContent = data.chapter;
  if (chapterCache.size > 30) {
    const first = chapterCache.keys().next().value;
    if (first) chapterCache.delete(first);
  }
  chapterCache.set(key, chapter);

  // Persist asynchronously without blocking playback start
  saveCachedChapter(workId || chapter.workId || 'unknown', chapter).catch(() => {});
  return chapter;
}
