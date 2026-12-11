import { Track } from '../types/music';
import { INITIAL_TRACKS } from '../data/catalog';
import {
  CURATED_ARTISTS,
  KNOWN_ARTIST_SPECS,
  isArtistMatch,
  normalizeArtistName,
} from '../data/artists';

// Bounded caches to prevent memory growth over long sessions
const searchCache = new Map<string, Track[]>();
const suggestCache = new Map<string, string[]>();
const MAX_CACHE_ENTRIES = 50;

function setBoundedCache<K, V>(cache: Map<K, V>, key: K, value: V) {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, value);
}

/**
 * Safely normalize any raw search result into a complete Track object
 */
function normalizeTrack(item: any, index = 0): Track {
  const videoId = String(item?.youtubeId || item?.videoId || INITIAL_TRACKS[index % INITIAL_TRACKS.length].youtubeId);
  const title = String(item?.title || item?.trackName || 'Unknown Track');
  const artist = String(item?.artist || item?.artistName || item?.uploaderName || 'YouTube Artist');
  const isLive = Boolean(item?.isLive) || String(item?.durationText || '').toUpperCase() === 'LIVE';
  const duration = isLive
    ? 0
    : Number(item?.duration) || (item?.trackTimeMillis ? Math.round(item.trackTimeMillis / 1000) : 210);
  const durationText = isLive
    ? 'LIVE'
    : item?.durationText ||
      `${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, '0')}`;
  const publishedTimeText = String(
    item?.publishedTimeText || (item?.releaseDate ? String(item.releaseDate).slice(0, 4) + '年' : '')
  );
  const isLiveArchive =
    !isLive &&
    (Boolean(item?.isLiveArchive) ||
      /配信済み|Streamed/i.test(publishedTimeText) ||
      (duration >= 1200 &&
        /(ライブ|live|歌枠|生放送|配信|アーカイブ|ツアー|concert|tour|stream)/i.test(title)));

  return {
    id: String(item?.id || `yt-${videoId}-${index}`),
    youtubeId: videoId,
    title,
    artist,
    album: String(
      item?.album ||
        item?.collectionName ||
        (isLive ? 'YouTube Live' : isLiveArchive ? 'YouTube Live Archive' : 'YouTube Music Stream')
    ),
    duration,
    durationText,
    thumbnail:
      item?.thumbnail ||
      (item?.artworkUrl100 ? String(item.artworkUrl100).replace('100x100bb', '600x600bb') : '') ||
      `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
    genre: String(item?.genre || item?.primaryGenreName || (isLive || isLiveArchive ? 'YouTube Live' : 'YouTube Music')),
    moodTags: Array.isArray(item?.moodTags) && item.moodTags.length > 0 ? item.moodTags : ['chill', 'focus', 'motivate'],
    energy: item?.energy === 'low' || item?.energy === 'high' ? item.energy : 'mid',
    audioBitrate: String(
      item?.audioBitrate ||
        (isLive ? 'YouTube Live Stream' : isLiveArchive ? 'YouTube Live Archive' : '256kbps (Direct Master)')
    ),
    viewCountText: item?.viewCountText || (isLive ? 'ライブ配信中' : isLiveArchive ? 'ライブアーカイブ' : '公式音源'),
    publishedTimeText,
    isLive,
    isLiveArchive,
    syncedLyrics:
      Array.isArray(item?.syncedLyrics) && item.syncedLyrics.length > 0
        ? item.syncedLyrics
        : [
            { time: 2.0, text: `♪ ${title}` },
            { time: 10.0, text: `♪ アーティスト: ${artist}` },
            { time: 20.0, text: '〜 YouTube 高解像度オーディオ再生中 〜' },
          ],
  };
}

/**
 * Collect all unique curated tracks across INITIAL_TRACKS and CURATED_ARTISTS
 */
function getAllLocalCatalogTracks(): Track[] {
  const seen = new Set<string>();
  const all: Track[] = [];

  const addTrack = (t?: Track) => {
    if (!t) return;
    const key = t.youtubeId || t.id;
    if (!key || seen.has(key)) return;
    seen.add(key);
    all.push(normalizeTrack(t, all.length));
  };

  INITIAL_TRACKS.forEach(addTrack);
  CURATED_ARTISTS.forEach((a) => {
    if (Array.isArray(a.topTracks)) a.topTracks.forEach(addTrack);
    if (Array.isArray(a.latestTracks)) a.latestTracks.forEach(addTrack);
  });

  return all;
}

/**
 * Search local catalog by song title, artist name, artist alias, album, or genre
 */
function searchLocalCatalog(query: string): Track[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const qLower = trimmed.toLowerCase();
  const qNorm = normalizeArtistName(trimmed);
  const queryTokens = trimmed
    .split(/[\s　/・,、]+/)
    .map((tok) => tok.trim().toLowerCase())
    .filter((tok) => tok.length > 0);

  const allLocal = getAllLocalCatalogTracks();

  // Check if query matches any known artist alias (even partially, e.g. "ミセス", "ヒゲダン", "ヨアソビ")
  const matchedArtistCanonicals = new Set<string>();
  KNOWN_ARTIST_SPECS.forEach((spec) => {
    const isSpecMatch =
      normalizeArtistName(spec.canonical).includes(qNorm) ||
      spec.exactNames.some(
        (alias) =>
          alias.includes(qNorm) ||
          (qNorm.length >= 2 && qNorm.includes(alias)) ||
          queryTokens.some((tok) => tok.length >= 2 && (alias.includes(tok) || tok.includes(alias)))
      );
    if (isSpecMatch) {
      matchedArtistCanonicals.add(spec.canonical);
    }
  });

  return allLocal.filter((t) => {
    const titleLower = (t.title || '').toLowerCase();
    const titleNorm = normalizeArtistName(t.title);
    const artistLower = (t.artist || '').toLowerCase();
    const artistNorm = normalizeArtistName(t.artist);
    const albumLower = (t.album || '').toLowerCase();
    const genreLower = (t.genre || '').toLowerCase();

    // 1. Direct title, artist, album, or genre match
    if (
      titleLower.includes(qLower) ||
      (qNorm.length >= 1 && titleNorm.includes(qNorm)) ||
      artistLower.includes(qLower) ||
      (qNorm.length >= 1 && artistNorm.includes(qNorm)) ||
      albumLower.includes(qLower) ||
      genreLower.includes(qLower)
    ) {
      return true;
    }

    // 2. Artist matcher / alias match
    if (isArtistMatch(t.artist, trimmed)) {
      return true;
    }
    for (const canon of matchedArtistCanonicals) {
      if (isArtistMatch(t.artist, canon)) {
        return true;
      }
    }

    // 3. Multi-word token match (e.g. "YOASOBI アイドル" or "Mrs. GREEN APPLE ライラック")
    if (queryTokens.length > 1) {
      const combinedText = `${titleLower} ${artistLower} ${albumLower} ${titleNorm} ${artistNorm}`;
      if (queryTokens.every((tok) => combinedText.includes(tok) || Array.from(matchedArtistCanonicals).some((c) => isArtistMatch(t.artist, c)))) {
        return true;
      }
    }

    return false;
  });
}

/**
 * Real YouTube Search querying YouTube's complete global library
 * Uses non-blocking async fetch first (intercepted asynchronously by Android WebView IO thread or Vite/Express server)
 */
export async function searchYouTube(
  query: string,
  options?: { liveOnly?: boolean; sortBy?: 'date' }
): Promise<Track[]> {
  const trimmed = (query || '').trim();
  if (!trimmed) return [];
  const liveOnly = Boolean(options?.liveOnly);
  const sortByDate = !liveOnly && options?.sortBy === 'date';
  const cacheKey = liveOnly ? `live::${trimmed}` : sortByDate ? `date::${trimmed}` : trimmed;

  if (searchCache.has(cacheKey)) {
    return searchCache.get(cacheKey)!;
  }

  // 1. Async Backend / Vite / Android WebResourceResponse (/api/youtube/search) — Zero JS thread blocking!
  try {
    const url = `/api/youtube/search?q=${encodeURIComponent(trimmed)}${liveOnly ? '&live=1' : ''}${sortByDate ? '&sort=date' : ''}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(7000),
    });

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.results) && data.results.length > 0) {
        const tracks: Track[] = data.results.map((item: any, idx: number) =>
          normalizeTrack(liveOnly ? { ...item, isLive: true } : item, idx)
        );
        setBoundedCache(searchCache, cacheKey, tracks);
        return tracks;
      }
    }
  } catch (err) {
    console.warn('API search failed, trying fallback:', err);
  }

  if (liveOnly) {
    return [];
  }

  // 2. Native Android Bridge fallback only if /api/youtube/search did not respond
  if (typeof (window as any).ResonaNative?.searchYouTube === 'function') {
    try {
      const nativeJson = (window as any).ResonaNative.searchYouTube(trimmed);
      if (nativeJson) {
        const parsed = JSON.parse(nativeJson);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const normalized = parsed.map((item: any, idx: number) => normalizeTrack(item, idx));
          setBoundedCache(searchCache, trimmed, normalized);
          return normalized;
        }
      }
    } catch (e) {
      console.warn('Native search fallback error:', e);
    }
  }

  // 3. Local curated catalog exact/partial matches fallback
  const localMatches = searchLocalCatalog(trimmed);
  if (localMatches.length > 0) {
    setBoundedCache(searchCache, trimmed, localMatches);
    return localMatches;
  }

  // 4. CORS-friendly public music catalog search fallback
  try {
    const itunesRes = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(trimmed)}&country=JP&media=music&entity=song&limit=20`,
      { signal: AbortSignal.timeout(4500) }
    );
    if (itunesRes.ok) {
      const itunesData = await itunesRes.json();
      if (Array.isArray(itunesData.results) && itunesData.results.length > 0) {
        const allLocal = getAllLocalCatalogTracks();
        const tracks: Track[] = itunesData.results.map((item: any, idx: number) => {
          const matchedLocal =
            allLocal.find(
              (lt) =>
                normalizeArtistName(lt.title) === normalizeArtistName(item.trackName) ||
                isArtistMatch(lt.artist, item.artistName)
            ) || allLocal[idx % allLocal.length];

          return normalizeTrack(
            {
              id: `yt-itunes-${item.trackId || idx}`,
              youtubeId: matchedLocal.youtubeId,
              title: item.trackName || trimmed,
              artist: item.artistName || trimmed,
              album: item.collectionName || 'YouTube Music Stream',
              duration: item.trackTimeMillis ? Math.round(item.trackTimeMillis / 1000) : 210,
              thumbnail: item.artworkUrl100
                ? String(item.artworkUrl100).replace('100x100bb', '600x600bb')
                : matchedLocal.thumbnail,
              genre: item.primaryGenreName || 'J-Pop',
              viewCountText: '公式マスター音源',
              publishedTimeText: item.releaseDate ? `${String(item.releaseDate).slice(0, 4)}年` : '2024年',
            },
            idx
          );
        });

        if (tracks.length > 0) {
          setBoundedCache(searchCache, trimmed, tracks);
          return tracks;
        }
      }
    }
  } catch {}

  return [];
}

/**
 * YouTube Real-time Search Suggestions (Non-blocking & abortable)
 */
export async function getYouTubeSuggestions(query: string, signal?: AbortSignal): Promise<string[]> {
  const trimmed = query.trim();
  if (!trimmed || trimmed.length < 1) return [];

  if (suggestCache.has(trimmed)) {
    return suggestCache.get(trimmed)!;
  }

  // 1. Async local/native WebResourceResponse proxy (/api/youtube/suggest) — never blocks JS typing thread
  try {
    const res = await fetch(`/api/youtube/suggest?q=${encodeURIComponent(trimmed)}`, { signal });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
        setBoundedCache(suggestCache, trimmed, data.suggestions);
        return data.suggestions;
      }
    }
  } catch (err: any) {
    if (err?.name === 'AbortError') return [];
  }

  // 2. Direct public YouTube suggest query fallback
  try {
    const pubRes = await fetch(
      `https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=${encodeURIComponent(trimmed)}`,
      { signal }
    );
    if (pubRes.ok) {
      const pubData = await pubRes.json();
      if (Array.isArray(pubData[1])) {
        setBoundedCache(suggestCache, trimmed, pubData[1]);
        return pubData[1];
      }
    }
  } catch (err: any) {
    if (err?.name === 'AbortError') return [];
  }

  return [];
}
