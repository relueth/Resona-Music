import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  Play,
  Pause,
  Shuffle,
  Heart,
  Check,
  Plus,
  Flame,
  Calendar,
  Share2,
  Search,
  ListPlus,
  RefreshCw,
} from 'lucide-react';
import { searchYouTube } from '../utils/youtubeSearch';
import { Artist } from '../types/artist';
import { Track } from '../types/music';
import { isTrackGenuinelyByArtist, isArtistMatch } from '../data/artists';

interface ArtistDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  artist: Artist | null;
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track, queue?: Track[]) => void;
  onTogglePlay: () => void;
  likedTrackIds: string[];
  onToggleLikeTrack: (trackId: string) => void;
  onOpenAddToPlaylist?: (track: Track) => void;
  isFollowing?: boolean;
  onToggleFollow?: (artist: Artist) => void;
}

export const ArtistDetailModal: React.FC<ArtistDetailModalProps> = ({
  isOpen,
  onClose,
  artist,
  currentTrack,
  isPlaying,
  onPlayTrack,
  onTogglePlay,
  likedTrackIds,
  onToggleLikeTrack,
  onOpenAddToPlaylist,
  isFollowing: propIsFollowing,
  onToggleFollow,
}) => {
  const [sortMode, setSortMode] = useState<'popular' | 'latest' | 'live'>('popular');
  const [filterQuery, setFilterQuery] = useState('');
  const [extraLoadedTracks, setExtraLoadedTracks] = useState<Track[]>([]);
  const [latestFetchedTracks, setLatestFetchedTracks] = useState<Track[]>([]);
  const [liveTracks, setLiveTracks] = useState<Track[]>([]);
  const [archiveTracks, setArchiveTracks] = useState<Track[]>([]);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isLoadingLatest, setIsLoadingLatest] = useState(false);
  const [isLoadingLive, setIsLoadingLive] = useState(false);
  const [selectedAlbumTitle, setSelectedAlbumTitle] = useState<string | null>(null);
  const [bioExpanded, setBioExpanded] = useState(false);

  const loadArtistLatestTracks = async (targetArtist: Artist) => {
    setIsLoadingLatest(true);
    try {
      const results = await searchYouTube(targetArtist.name, { sortBy: 'date' });
      const genuine = results.filter((t) => Boolean(t?.youtubeId) && isTrackGenuinelyByArtist(t, targetArtist));
      setLatestFetchedTracks(genuine);
    } catch {
      setLatestFetchedTracks([]);
    } finally {
      setIsLoadingLatest(false);
    }
  };

  const loadArtistLiveStreams = async (targetArtist: Artist) => {
    setIsLoadingLive(true);
    try {
      const [results, archiveSearchResults] = await Promise.all([
        searchYouTube(targetArtist.name, { liveOnly: true }),
        searchYouTube(`${targetArtist.name} ライブ 配信`),
      ]);
      const lowerArtist = targetArtist.name.toLowerCase();
      const existingLive = [...targetArtist.topTracks, ...(targetArtist.latestTracks || [])].filter(
        (t) => Boolean(t?.isLive)
      );
      const liveMap = new Map<string, Track>();
      [...existingLive, ...results].forEach((t) => {
        if (!t?.youtubeId) return;
        const matchesArtist =
          isArtistMatch(t.artist, targetArtist.name) ||
          (t.title || '').toLowerCase().includes(lowerArtist);
        if (matchesArtist) {
          liveMap.set(t.youtubeId, { ...t, isLive: true, isLiveArchive: false, duration: 0, durationText: 'LIVE' });
        }
      });

      const existingArchives = [...targetArtist.topTracks, ...(targetArtist.latestTracks || [])].filter(
        (t) => Boolean(t?.isLiveArchive) && !t?.isLive
      );
      const archiveMap = new Map<string, Track>();
      [...existingArchives, ...archiveSearchResults].forEach((t) => {
        if (!t?.youtubeId || liveMap.has(t.youtubeId) || t.isLive) return;
        const matchesArtist =
          isArtistMatch(t.artist, targetArtist.name) ||
          (t.title || '').toLowerCase().includes(lowerArtist);
        if (!matchesArtist) return;
        const looksArchive =
          Boolean(t.isLiveArchive) ||
          /配信済み|Streamed/i.test(t.publishedTimeText || '') ||
          ((t.duration || 0) >= 600 &&
            /(ライブ|live|歌枠|生放送|配信|アーカイブ|ツアー|concert|tour)/i.test(t.title || '')) ||
          /(歌枠|アーカイブ|生放送|ライブ配信|live\s*archive)/i.test(t.title || '');
        if (looksArchive) {
          archiveMap.set(t.youtubeId, { ...t, isLive: false, isLiveArchive: true });
        }
      });

      setLiveTracks(Array.from(liveMap.values()));
      setArchiveTracks(Array.from(archiveMap.values()));
    } catch {
      setLiveTracks([]);
      setArchiveTracks([]);
    } finally {
      setIsLoadingLive(false);
    }
  };

  useEffect(() => {
    setSortMode('popular');
    setExtraLoadedTracks([]);
    setLatestFetchedTracks([]);
    setLiveTracks([]);
    setArchiveTracks([]);
    setSelectedAlbumTitle(null);
    setFilterQuery('');
    setBioExpanded(false);
    if (isOpen && artist) {
      loadArtistLiveStreams(artist);
      loadArtistLatestTracks(artist);
    }
  }, [artist?.id, isOpen]);

  const [localIsFollowing, setLocalIsFollowing] = useState<boolean>(false);

  useEffect(() => {
    if (!artist) return;
    try {
      const saved = localStorage.getItem(`resona_artist_follow_${artist.id}`);
      setLocalIsFollowing(saved === 'true');
    } catch {
      setLocalIsFollowing(false);
    }
  }, [artist?.id]);

  const isFollowing = propIsFollowing !== undefined ? propIsFollowing : localIsFollowing;

  const toggleFollow = () => {
    if (!artist) return;
    if (onToggleFollow) {
      onToggleFollow(artist);
      return;
    }
    const next = !isFollowing;
    setLocalIsFollowing(next);
    try {
      localStorage.setItem(`resona_artist_follow_${artist.id}`, String(next));
    } catch {}
  };

  const parseViewCount = (text?: string): number => {
    if (!text) return 0;
    if (text.includes('億')) {
      const num = parseFloat(text.replace(/[^0-9.]/g, ''));
      return (num || 1) * 100000000;
    } else if (text.includes('万')) {
      const num = parseFloat(text.replace(/[^0-9.]/g, ''));
      return (num || 1) * 10000;
    }
    return parseInt(text.replace(/[^0-9]/g, ''), 10) || 0;
  };

  const parseReleaseRecency = (text?: string, title?: string, isLive?: boolean): number => {
    const nowSec = Math.floor(Date.now() / 1000);
    if (isLive) return nowSec + 10_000_000;

    const rawText = (text || '').trim();
    if (rawText) {
      // Japanese relative time: e.g. "3 時間前", "2 日前 に配信済み", "3 週間前", "5 か月前", "1 年前"
      const jaRel = rawText.match(/(\d+)\s*(秒|分|時間|日|週間|か月|ヶ月|カ月|年)前/);
      if (jaRel) {
        const val = parseInt(jaRel[1], 10);
        const unit = jaRel[2];
        const unitSec: Record<string, number> = {
          秒: 1,
          分: 60,
          時間: 3600,
          日: 86400,
          週間: 604800,
          か月: 2592000,
          ヶ月: 2592000,
          カ月: 2592000,
          年: 31536000,
        };
        return nowSec - val * (unitSec[unit] || 86400);
      }

      // English relative time: e.g. "2 days ago", "Streamed 3 weeks ago", "1 year ago"
      const enRel = rawText.match(/(\d+)\s*(second|minute|hour|day|week|month|year)s?\s*ago/i);
      if (enRel) {
        const val = parseInt(enRel[1], 10);
        const unit = enRel[2].toLowerCase();
        const unitSec: Record<string, number> = {
          second: 1,
          minute: 60,
          hour: 3600,
          day: 86400,
          week: 604800,
          month: 2592000,
          year: 31536000,
        };
        return nowSec - val * (unitSec[unit] || 86400);
      }

      // Full or year-month date: e.g. "2026/11/05", "2025-08-12", "2026年5月"
      const fullDate = rawText.match(/(20\d{2}|19\d{2})[\/\-年](\d{1,2})(?:[\/\-月](\d{1,2}))?/);
      if (fullDate) {
        const y = parseInt(fullDate[1], 10);
        const m = Math.max(1, Math.min(12, parseInt(fullDate[2], 10)));
        const d = fullDate[3] ? Math.max(1, Math.min(31, parseInt(fullDate[3], 10))) : 15;
        return Math.floor(Date.UTC(y, m - 1, d) / 1000);
      }
    }

    // Fallback: 4-digit year in publishedTimeText or title
    const combined = `${rawText} ${title || ''}`;
    const yearMatch = combined.match(/(20\d{2}|19\d{2})/);
    if (yearMatch) {
      const y = parseInt(yearMatch[1], 10);
      return Math.floor(Date.UTC(y, 6, 1) / 1000);
    }

    if (combined.includes('最新')) {
      return nowSec - 86400 * 30;
    }

    return 0;
  };

  const handleLoadMoreFromYouTube = async () => {
    if (!artist || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const results = await searchYouTube(`${artist.name} Official MV`);
      if (results && results.length > 0) {
        setExtraLoadedTracks((prev) => {
          const existingIds = new Set([
            ...artist.topTracks.map((t) => t.youtubeId),
            ...(artist.latestTracks || []).map((t) => t.youtubeId),
            ...prev.map((t) => t.youtubeId),
          ]);
          const newItems = results.filter((t) => {
            if (existingIds.has(t.youtubeId)) return false;
            return isTrackGenuinelyByArtist(t, artist);
          });
          return [...prev, ...newItems];
        });
      }
    } catch (e) {
      console.warn('Failed to load more tracks for artist:', e);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const displayedTracks = useMemo(() => {
    if (!artist) return [];

    if (sortMode === 'live') {
      const seen = new Set<string>();
      const sortedArchives = [...archiveTracks].sort(
        (a, b) =>
          parseReleaseRecency(b.publishedTimeText, b.title, false) -
          parseReleaseRecency(a.publishedTimeText, a.title, false)
      );
      let liveList = [...liveTracks, ...sortedArchives].filter((t) => {
        if (!t?.youtubeId || seen.has(t.youtubeId)) return false;
        seen.add(t.youtubeId);
        return true;
      });
      if (filterQuery.trim()) {
        const q = filterQuery.toLowerCase().trim();
        liveList = liveList.filter(
          (t) =>
            (t.title || '').toLowerCase().includes(q) ||
            (t.artist || '').toLowerCase().includes(q)
        );
      }
      return liveList;
    }

    const trackMap = new Map<string, Track>();
    const registerTrack = (t: Track) => {
      if (isTrackGenuinelyByArtist(t, artist)) {
        const key = t.youtubeId || t.id;
        const existing = trackMap.get(key);
        // Prefer the entry that has a richer publishedTimeText / viewCountText
        if (!existing || (!existing.publishedTimeText && t.publishedTimeText)) {
          trackMap.set(key, t);
        }
      }
    };

    artist.topTracks.forEach(registerTrack);
    if (artist.latestTracks) {
      artist.latestTracks.forEach(registerTrack);
    }
    latestFetchedTracks.forEach(registerTrack);
    extraLoadedTracks.forEach(registerTrack);

    const combinedList = Array.from(trackMap.values());

    let sortedList: Track[];
    if (sortMode === 'popular') {
      sortedList = [...combinedList].sort((a, b) => {
        const vA = parseViewCount(a.viewCountText);
        const vB = parseViewCount(b.viewCountText);
        if (vA !== vB) return vB - vA;
        return (b.duration || 200) - (a.duration || 200);
      });
    } else {
      sortedList = [...combinedList].sort((a, b) => {
        const rA = parseReleaseRecency(a.publishedTimeText, a.title || a.album, a.isLive);
        const rB = parseReleaseRecency(b.publishedTimeText, b.title || b.album, b.isLive);
        if (rA !== rB) return rB - rA;
        return parseViewCount(b.viewCountText) - parseViewCount(a.viewCountText);
      });
    }

    if (selectedAlbumTitle) {
      sortedList = sortedList.filter((t) => (t.album || '').toLowerCase().includes(selectedAlbumTitle.toLowerCase()));
    }

    if (filterQuery.trim()) {
      const q = filterQuery.toLowerCase().trim();
      sortedList = sortedList.filter(
        (t) =>
          (t.title || '').toLowerCase().includes(q) ||
          (t.album || '').toLowerCase().includes(q) ||
          (t.genre || '').toLowerCase().includes(q)
      );
    }
    return sortedList;
  }, [artist, sortMode, filterQuery, extraLoadedTracks, latestFetchedTracks, liveTracks, archiveTracks, selectedAlbumTitle]);

  if (!isOpen || !artist) return null;

  const isCurrentArtistPlaying = Boolean(
    isPlaying &&
      currentTrack &&
      artist?.name &&
      currentTrack?.artist &&
      ((currentTrack.artist || '').toLowerCase().includes((artist.name || '').toLowerCase()) ||
        (artist.name || '').toLowerCase().includes((currentTrack.artist || '').toLowerCase()))
  );

  const handlePlayAll = () => {
    if (displayedTracks.length > 0) {
      onPlayTrack(displayedTracks[0], displayedTracks);
    }
  };

  const handleShufflePlay = () => {
    if (displayedTracks.length > 0) {
      const shuffled = [...displayedTracks].sort(() => Math.random() - 0.5);
      onPlayTrack(shuffled[0], shuffled);
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const totalLiveCount = liveTracks.length + archiveTracks.length;
  const activeLiveTracks = useMemo(
    () => (sortMode === 'live' ? displayedTracks.filter((t) => Boolean(t.isLive)) : []),
    [sortMode, displayedTracks]
  );
  const archiveLiveTracks = useMemo(
    () => (sortMode === 'live' ? displayedTracks.filter((t) => !t.isLive) : []),
    [sortMode, displayedTracks]
  );

  const renderArtistTrackRow = (track: Track, idx: number, queueList: Track[]) => {
    const isCurrent =
      currentTrack?.id === track.id || currentTrack?.youtubeId === track.youtubeId;
    const isLiked = likedTrackIds.includes(track.id);

    return (
      <div
        key={`${track.id}-${idx}`}
        onClick={() => onPlayTrack(track, queueList)}
        className={`py-2.5 px-2 sm:px-3 -mx-2 sm:-mx-3 rounded-lg transition-colors cursor-pointer flex items-center justify-between group ${
          isCurrent ? 'bg-white/[0.09]' : 'hover:bg-white/[0.06]'
        }`}
      >
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          {/* Track Index or Animated Equalizer */}
          <div className="w-6 text-center text-xs font-medium text-neutral-400 shrink-0 tabular-nums">
            {isCurrent && isPlaying ? (
              <div className="h-3.5 flex items-end justify-center gap-[2px]">
                <span className="w-[3px] bg-white rounded-full eq-bar-1" />
                <span className="w-[3px] bg-white rounded-full eq-bar-2" />
                <span className="w-[3px] bg-white rounded-full eq-bar-3" />
              </div>
            ) : (
              <span>{idx + 1}</span>
            )}
          </div>

          {/* Crisp Square Thumbnail */}
          <div className="relative w-12 h-12 rounded-[4px] overflow-hidden shrink-0 bg-neutral-900">
            <img
              src={track.thumbnail}
              alt={track.title}
              className="w-full h-full object-cover"
            />
            <div
              className={`absolute inset-0 bg-black/55 flex items-center justify-center transition-opacity ${
                isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              }`}
            >
              {isCurrent && isPlaying ? (
                <Pause className="w-4 h-4 fill-white text-white" />
              ) : (
                <Play className="w-4 h-4 fill-white text-white ml-0.5" />
              )}
            </div>
          </div>

          {/* Track Meta */}
          <div className="min-w-0 flex-1">
            <h4 className={`text-sm font-medium truncate flex items-center gap-1.5 ${isCurrent ? 'text-white font-semibold' : 'text-white'}`}>
              {track.isLive && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#ff0033] text-[9px] font-extrabold text-white shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  LIVE
                </span>
              )}
              {!track.isLive && track.isLiveArchive && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-white/[0.12] border border-white/15 text-[9px] font-bold text-neutral-200 shrink-0">
                  アーカイブ
                </span>
              )}
              <span className="truncate">{track.title}</span>
            </h4>
            <div className="text-xs text-neutral-400 truncate mt-0.5 flex items-center gap-1.5">
              <span className="truncate">{track.album || 'シングル'}</span>
              {track.viewCountText && (
                <>
                  <span className="text-neutral-600">•</span>
                  <span className="shrink-0">{track.viewCountText}</span>
                </>
              )}
              {track.publishedTimeText && (
                <>
                  <span className="text-neutral-600">•</span>
                  <span className="shrink-0">{track.publishedTimeText}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right Actions */}
        <div
          className="flex items-center gap-1 shrink-0 ml-3"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => onToggleLikeTrack(track.id)}
            className="w-9 h-9 rounded-full flex items-center justify-center text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="お気に入り"
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#ff0033] text-[#ff0033]' : ''}`} />
          </button>

          {onOpenAddToPlaylist && (
            <button
              onClick={() => onOpenAddToPlaylist(track)}
              className="w-9 h-9 rounded-full flex items-center justify-center text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="プレイリストに追加"
              aria-label="プレイリストに追加"
            >
              <ListPlus className="w-4 h-4" />
            </button>
          )}

          <span className="text-xs text-neutral-400 tabular-nums w-12 text-right hidden sm:inline-block">
            {track.isLive ? 'LIVE' : track.durationText || formatDuration(track.duration)}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#030303] text-white flex flex-col font-sans select-none animate-fade-in no-scrollbar">
      {/* Sticky Minimal Top Navigation */}
      <div className="sticky top-0 z-40 flex items-center justify-between px-4 sm:px-6 h-14 bg-[#030303]/95 border-b border-white/[0.06]">
        <button
          onClick={onClose}
          className="w-10 h-10 rounded-full hover:bg-white/10 active:scale-90 flex items-center justify-center text-white transition-all cursor-pointer"
          title="戻る"
          aria-label="戻る"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-sm font-bold text-white truncate max-w-[200px] sm:max-w-md">
            {artist.name}
          </span>
          {artist.verified && (
            <span className="w-4 h-4 rounded-full bg-white text-black flex items-center justify-center text-[10px] font-bold shrink-0">
              ✓
            </span>
          )}
        </div>

        <button
          onClick={() => {
            if (navigator.share) {
              navigator
                .share({
                  title: `${artist.name} - Super Music`,
                  text: `${artist.name}の楽曲をSuper Musicで聴く`,
                  url: window.location.href,
                })
                .catch(() => {});
            }
          }}
          className="w-10 h-10 rounded-full hover:bg-white/10 active:scale-90 flex items-center justify-center text-neutral-300 hover:text-white transition-all cursor-pointer"
          title="共有"
          aria-label="共有"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      {/* Edge-to-Edge YouTube Music Artist Banner */}
      <div className="relative w-full h-72 sm:h-80 md:h-[360px] overflow-hidden shrink-0">
        <img
          src={artist.bannerImage || artist.avatar}
          alt={artist.name}
          className="w-full h-full object-cover object-center brightness-[0.65] scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-[#030303]/55 to-black/20" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#030303]/85 via-[#030303]/25 to-transparent" />

        <div className="absolute bottom-6 left-0 right-0 max-w-5xl mx-auto px-5 sm:px-8">
          <div className="flex items-end gap-5">
            <div className="relative hidden sm:block w-28 h-28 md:w-32 md:h-32 rounded-full overflow-hidden border border-white/20 shadow-2xl shrink-0 bg-neutral-900">
              <img src={artist.avatar} alt={artist.name} className="w-full h-full object-cover" />
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center gap-2 text-xs text-neutral-300 font-medium">
                {artist.verified && (
                  <span className="inline-flex items-center gap-1 text-white">
                    <span className="w-4 h-4 rounded-full bg-white text-black inline-flex items-center justify-center text-[10px] font-bold">
                      ✓
                    </span>
                    公式アーティスト
                  </span>
                )}
                <span className="text-neutral-500">•</span>
                <span>{artist.genre}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight truncate leading-none">
                {artist.name}
              </h1>

              {artist.bio && (
                <p
                  onClick={() => setBioExpanded((prev) => !prev)}
                  className={`text-xs sm:text-sm text-neutral-300 max-w-2xl leading-relaxed cursor-pointer ${
                    bioExpanded ? '' : 'line-clamp-2'
                  }`}
                >
                  {artist.bio}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-400 pt-0.5">
                <span className="text-neutral-200 font-medium">{artist.monthlyListeners}</span>
                <span>•</span>
                <span>チャンネル登録者 {artist.followersCount}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 max-w-5xl w-full mx-auto px-5 sm:px-8 pt-2 pb-36 space-y-10">
        {/* Clean Action Pills Row */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleShufflePlay}
            className="px-6 py-2.5 rounded-full bg-white hover:bg-neutral-200 active:scale-95 text-black font-bold text-sm flex items-center gap-2 transition-all cursor-pointer shadow-lg"
          >
            <Shuffle className="w-4 h-4" />
            <span>シャッフル</span>
          </button>

          <button
            onClick={isCurrentArtistPlaying ? onTogglePlay : handlePlayAll}
            className="px-6 py-2.5 rounded-full bg-white/[0.1] hover:bg-white/[0.18] active:scale-95 text-white font-semibold text-sm flex items-center gap-2 transition-all cursor-pointer border border-white/[0.1]"
          >
            {isCurrentArtistPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-current" />
                <span>一時停止</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current ml-0.5" />
                <span>すべて再生</span>
              </>
            )}
          </button>

          <button
            onClick={toggleFollow}
            className={`px-5 py-2.5 rounded-full text-sm font-semibold flex items-center gap-1.5 transition-all cursor-pointer border ${
              isFollowing
                ? 'bg-white/[0.12] text-white border-white/25 hover:bg-white/[0.18]'
                : 'bg-transparent text-white border-white/25 hover:bg-white/[0.08]'
            }`}
          >
            {isFollowing ? (
              <>
                <Check className="w-4 h-4" />
                <span>フォロー中</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>フォロー</span>
              </>
            )}
          </button>
        </div>

        {/* Now Live Banner (shown when artist has active live streams) */}
        {liveTracks.length > 0 && sortMode !== 'live' && (
          <div
            onClick={() => onPlayTrack(liveTracks[0], liveTracks)}
            className="p-3.5 rounded-xl bg-gradient-to-r from-[#ff0033]/20 via-[#1f0a10] to-[#161616] border border-[#ff0033]/35 flex items-center justify-between gap-3 cursor-pointer hover:border-[#ff0033]/60 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <img
                src={liveTracks[0].thumbnail}
                alt={liveTracks[0].title}
                className="w-12 h-12 rounded-md object-cover shrink-0 bg-neutral-900"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#ff4d6d]">
                  <span className="w-2 h-2 rounded-full bg-[#ff0033] animate-pulse" />
                  LIVE 配信中 ({liveTracks.length}件)
                </div>
                <div className="text-sm font-bold text-white truncate">{liveTracks[0].title}</div>
                <div className="text-xs text-neutral-300 truncate">{liveTracks[0].viewCountText || 'タップして再生'}</div>
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSortMode('live');
              }}
              className="px-3.5 py-1.5 rounded-full bg-white text-black text-xs font-bold shrink-0 cursor-pointer"
            >
              一覧
            </button>
          </div>
        )}

        {/* Songs Section */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-baseline gap-2.5">
                <span>{sortMode === 'live' ? 'ライブ配信' : '曲'}</span>
                <span className="text-xs font-medium text-neutral-400">
                  {displayedTracks.length}{sortMode === 'live' ? '件' : '曲'}
                </span>
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                {sortMode === 'live'
                  ? '現在配信中のYouTubeライブ'
                  : sortMode === 'popular'
                  ? '人気の楽曲（ストリーミング再生回数順）'
                  : '最新リリース順'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* YouTube Music Style Sort Chips (人気順 / 最新順 / ライブ) */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setSortMode('popular')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    sortMode === 'popular'
                      ? 'bg-white text-black'
                      : 'bg-white/[0.08] text-neutral-200 hover:bg-white/[0.15]'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>人気順</span>
                </button>

                <button
                  onClick={() => {
                    setSortMode('latest');
                    if (latestFetchedTracks.length === 0 && !isLoadingLatest) {
                      loadArtistLatestTracks(artist);
                    }
                  }}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    sortMode === 'latest'
                      ? 'bg-white text-black'
                      : 'bg-white/[0.08] text-neutral-200 hover:bg-white/[0.15]'
                  }`}
                >
                  {isLoadingLatest && sortMode === 'latest' ? (
                    <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Calendar className="w-3.5 h-3.5" />
                  )}
                  <span>最新順</span>
                </button>

                <button
                  onClick={() => {
                    setSortMode('live');
                    if (totalLiveCount === 0 && !isLoadingLive) {
                      loadArtistLiveStreams(artist);
                    }
                  }}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    sortMode === 'live'
                      ? 'bg-white text-black'
                      : 'bg-white/[0.08] text-neutral-200 hover:bg-white/[0.15]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      liveTracks.length > 0 ? 'bg-[#ff0033] animate-pulse' : 'bg-[#ff0033]/70'
                    }`}
                  />
                  <span>ライブ{totalLiveCount > 0 ? ` (${totalLiveCount})` : ''}</span>
                </button>
              </div>

              {/* Compact Search Filter */}
              <div className="relative flex-1 sm:flex-none sm:w-56">
                <input
                  type="text"
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  placeholder="曲を絞り込み..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white/[0.06] border border-white/[0.08] text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-white/30 transition-colors"
                />
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2" />
              </div>
            </div>
          </div>

          {selectedAlbumTitle && (
            <div className="flex items-center gap-2">
              <span className="text-xs px-3 py-1 rounded-full bg-white/10 text-white font-medium">
                アルバム: {selectedAlbumTitle}
              </span>
              <button
                onClick={() => setSelectedAlbumTitle(null)}
                className="text-xs text-neutral-400 hover:text-white underline cursor-pointer"
              >
                絞り込みを解除
              </button>
            </div>
          )}

          {/* Borderless Flat YouTube Music Track Rows */}
          {sortMode === 'live' && isLoadingLive ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2.5 text-xs text-neutral-400">
              <span className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin" />
              <span>{artist.name} のライブ配信・アーカイブを検索中...</span>
            </div>
          ) : sortMode === 'live' && displayedTracks.length === 0 ? (
            <div className="py-10 text-center text-sm text-neutral-400 space-y-3">
              <p>現在 {artist.name} のライブ配信やアーカイブは見つかりませんでした。</p>
              <button
                onClick={() => loadArtistLiveStreams(artist)}
                className="px-4 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-xs font-semibold text-white cursor-pointer"
              >
                ライブ・アーカイブを再検索
              </button>
            </div>
          ) : sortMode === 'live' ? (
            <div className="space-y-6">
              {activeLiveTracks.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-neutral-300">
                    <span className="w-2 h-2 rounded-full bg-[#ff0033] animate-pulse" />
                    <span>配信中のライブ ({activeLiveTracks.length})</span>
                  </div>
                  <div className="divide-y divide-white/[0.06]">
                    {activeLiveTracks.map((track, idx) => renderArtistTrackRow(track, idx, activeLiveTracks))}
                  </div>
                </div>
              )}

              {archiveLiveTracks.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-neutral-300">
                    <span className="w-2 h-2 rounded-full bg-neutral-400" />
                    <span>ライブアーカイブ（過去の配信・{archiveLiveTracks.length}）</span>
                  </div>
                  <div className="divide-y divide-white/[0.06]">
                    {archiveLiveTracks.map((track, idx) => renderArtistTrackRow(track, idx, archiveLiveTracks))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {displayedTracks.map((track, idx) => renderArtistTrackRow(track, idx, displayedTracks))}
            </div>
          )}

          {/* Load More from YouTube */}
          <div className="pt-2">
            <button
              onClick={handleLoadMoreFromYouTube}
              disabled={isLoadingMore}
              className="px-5 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/[0.08] text-xs font-semibold text-white transition-colors cursor-pointer inline-flex items-center gap-2"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingMore ? 'animate-spin' : ''}`} />
              <span>
                {isLoadingMore
                  ? `${artist.name} の楽曲を読み込み中...`
                  : `${artist.name} の楽曲をさらにYouTubeから読み込む`}
              </span>
            </button>
          </div>
        </div>

        {/* Discography / Albums Shelf */}
        {artist.albums && artist.albums.length > 0 && (
          <div className="space-y-4 pt-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                アルバム・ディスコグラフィー
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
              {artist.albums.map((album) => {
                const isSelected = selectedAlbumTitle === album.title;
                return (
                  <div
                    key={album.id}
                    onClick={() => setSelectedAlbumTitle(isSelected ? null : album.title)}
                    className="group cursor-pointer space-y-2.5"
                  >
                    <div
                      className={`relative aspect-square rounded-lg overflow-hidden bg-neutral-900 shadow-lg transition-all ${
                        isSelected ? 'ring-2 ring-white' : ''
                      }`}
                    >
                      <img
                        src={album.coverImage}
                        alt={album.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-black/75 backdrop-blur-md text-white flex items-center justify-center opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 transition-all shadow-lg">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </div>
                      {isSelected && (
                        <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-white text-black text-[10px] font-bold">
                          選択中
                        </div>
                      )}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-white truncate group-hover:underline">
                        {album.title}
                      </h4>
                      <p className="text-xs text-neutral-400 mt-0.5">
                        アルバム • {album.year}年 • {album.trackCount}曲
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
