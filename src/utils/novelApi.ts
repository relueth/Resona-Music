import { NovelChapterContent, NovelWork } from '../types/novel';

const workCache = new Map<string, NovelWork>();
const chapterCache = new Map<string, NovelChapterContent>();

export async function searchNovels(
  query: string,
  source: 'all' | 'narou' | 'kakuyomu' = 'all'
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

export async function fetchNovelChapter(chapterUrl: string): Promise<NovelChapterContent> {
  const key = chapterUrl.trim();
  if (chapterCache.has(key)) {
    return chapterCache.get(key)!;
  }

  const res = await fetch(`/api/novel/chapter?url=${encodeURIComponent(key)}`, {
    signal: AbortSignal.timeout(10000),
  });
  const data = await res.json();
  if (!res.ok || data.error || !data.chapter) {
    throw new Error(data.error || '本文の取得に失敗しました');
  }
  if (chapterCache.size > 30) {
    const first = chapterCache.keys().next().value;
    if (first) chapterCache.delete(first);
  }
  chapterCache.set(key, data.chapter);
  return data.chapter;
}
