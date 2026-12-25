import React, { useState, useEffect, useRef, useCallback, useMemo, useDeferredValue } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Shuffle,
  Repeat,
  Repeat1,
  Search,
  Home,
  Compass,
  Library,
  Sparkles,
  Sliders,
  Smartphone,
  Youtube,
  Code2,
  Download,
  Heart,
  Plus,
  Radio,
  ExternalLink,
  Flame,
  Moon,
  Brain,
  Car,
  Headphones,
  Check,
  History,
  Clock,
  Trash2,
  Users,
  Mic2,
  ChevronRight,
  ListPlus,
  X,
  ArrowRight,
  LayoutGrid,
  Music2,
  BookOpen,
  Layers,
  RefreshCw,
} from 'lucide-react';

import { Track, Playlist, MoodId, EqualizerBands } from './types/music';
import { Artist } from './types/artist';
import { NovelWork, NovelChapterContent } from './types/novel';
import { INITIAL_TRACKS, INITIAL_PLAYLISTS } from './data/catalog';
import { getArtistProfile, searchArtists, CURATED_ARTISTS } from './data/artists';
import { humanRandomShuffle, standardFisherYatesShuffle } from './utils/shuffleAlgorithm';
import { setupMediaSession, updateMediaSessionPlaybackState, updateMediaSessionPosition } from './utils/mediaSession';
import { recordMoodListenEvent, recommendTracksByMood } from './utils/moodEngine';
import { playbackClock } from './utils/playbackClock';
import { fetchNovelWork, fetchNovelChapter } from './utils/novelApi';
import { prefetchNovelChapters } from './utils/novelOfflineCache';
import { novelTts } from './utils/novelTts';

import { UnifiedAudioEngine, UnifiedAudioEngineRef } from './components/UnifiedAudioEngine';
import { PocketModeModal } from './components/PocketModeModal';
import { MaterialPlayerModal } from './components/MaterialPlayerModal';
import { ArtistDetailModal } from './components/ArtistDetailModal';
import { BottomPlayerBar } from './components/BottomPlayerBar';
import { AudioEqualizerModal } from './components/AudioEqualizerModal';
import { FeelingRecommendModal } from './components/FeelingRecommendModal';
import { AndroidWidgetsModal } from './components/AndroidWidgetsModal';
import { YouTubePlaylistImporter } from './components/YouTubePlaylistImporter';
import { KotlinArchitectureModal } from './components/KotlinArchitectureModal';
import { AddToPlaylistModal } from './components/AddToPlaylistModal';
import { PlaylistDetailModal } from './components/PlaylistDetailModal';
import { DualMixerModal } from './components/DualMixerModal';
import { AudiobookPanel } from './components/AudiobookPanel';
import { AppUpdateModal } from './components/AppUpdateModal';
import { downloadVerifiedApk } from './utils/apkDownloader';
import {
  getInstalledAppVersion,
  getSavedUpdateSource,
  getAutoCheckUpdate,
  checkForAppUpdate,
  UpdateCheckResult,
} from './utils/appUpdater';
import { searchYouTube, getYouTubeSuggestions } from './utils/youtubeSearch';
import { startBackgroundAudioKeepAlive, stopBackgroundAudioKeepAlive } from './utils/backgroundAudioKeepAlive';

export default function App() {
  // Navigation
  const [activeTab, setActiveTab] = useState<'home' | 'search' | 'feelings' | 'audiobook' | 'library'>('home');

  // Playback State (No pre-loaded default tracks — only user's played/searched/saved songs)
  const [tracks, setTracks] = useState<Track[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('resona_user_tracks');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('resona_user_tracks', JSON.stringify(tracks.slice(0, 200)));
    } catch {}
  }, [tracks]);

  // Playlists with LocalStorage Persistence (Exclude any old pre-loaded curated playlists)
  const [playlists, setPlaylists] = useState<Playlist[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('resona_user_playlists');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((pl: Playlist) => pl && !pl.isCurated);
        }
      }
    } catch {}
    return [];
  });

  // Sync playlists to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('resona_user_playlists', JSON.stringify(playlists));
    } catch {}
  }, [playlists]);

  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const currentTimeRef = useRef<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(85);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [shuffleMode, setShuffleMode] = useState<'off' | 'human' | 'standard'>('human');
  const [repeatMode, setRepeatMode] = useState<'off' | 'all' | 'one'>('all');
  const [queue, setQueue] = useState<Track[]>([]);
  const [currentQueueIndex, setCurrentQueueIndex] = useState<number>(0);
  const [activeMood, setActiveMood] = useState<MoodId>('chill');

  // Widget / Notification Thumbnail Privacy Toggle
  const [hideWidgetThumbnail, setHideWidgetThumbnail] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return localStorage.getItem('resona_hide_widget_thumbnail') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('resona_hide_widget_thumbnail', hideWidgetThumbnail ? '1' : '0');
    } catch {}
    try {
      const native = (window as any).ResonaNative;
      if (native && typeof native.setHideWidgetThumbnail === 'function') {
        native.setHideWidgetThumbnail(hideWidgetThumbnail);
      }
    } catch {}
  }, [hideWidgetThumbnail]);

  // Deck B & Deck C (Sub Audio Engines for up to 3-Song Simultaneous Playback)
  const [subTrack, setSubTrack] = useState<Track | null>(null);
  const [isSubPlaying, setIsSubPlaying] = useState<boolean>(false);
  const [subVolume, setSubVolume] = useState<number>(45);
  const [isSubMuted, setIsSubMuted] = useState<boolean>(false);
  const [subTrack2, setSubTrack2] = useState<Track | null>(null);
  const [isSubPlaying2, setIsSubPlaying2] = useState<boolean>(false);
  const [subVolume2, setSubVolume2] = useState<number>(45);
  const [isSubMuted2, setIsSubMuted2] = useState<boolean>(false);
  const [isMixerOpen, setIsMixerOpen] = useState<boolean>(false);
  const subPlayerRef = useRef<UnifiedAudioEngineRef>(null);
  const subPlayer2Ref = useRef<UnifiedAudioEngineRef>(null);
  const pendingMainSeekRef = useRef<{ youtubeId: string; seconds: number } | null>(null);
  const pendingSubSeekRef = useRef<{ youtubeId: string; seconds: number } | null>(null);
  const pendingSub2SeekRef = useRef<{ youtubeId: string; seconds: number } | null>(null);

  // Audiobook (Narou / Kakuyomu Narration State)
  const [bookshelf, setBookshelf] = useState<NovelWork[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('resona_audiobook_shelf');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Migrate legacy lastReadChapterIndex/lastReadParagraphIndex keys if present
          return parsed.map((b: any) => ({
            ...b,
            lastReadChapterIdx:
              b.lastReadChapterIdx !== undefined
                ? b.lastReadChapterIdx
                : b.lastReadChapterIndex !== undefined
                ? b.lastReadChapterIndex
                : undefined,
            lastReadParagraphIdx:
              b.lastReadParagraphIdx !== undefined
                ? b.lastReadParagraphIdx
                : b.lastReadParagraphIndex !== undefined
                ? b.lastReadParagraphIndex
                : undefined,
            updatedAt: b.updatedAt ?? b.lastReadAt,
          }));
        }
      }
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('resona_audiobook_shelf', JSON.stringify(bookshelf.slice(0, 60)));
    } catch {}
  }, [bookshelf]);

  const [activeNovel, setActiveNovel] = useState<NovelWork | null>(null);
  const [activeChapter, setActiveChapter] = useState<NovelChapterContent | null>(null);
  const [activeParagraphIdx, setActiveParagraphIdx] = useState<number>(0);
  const [isNovelSpeaking, setIsNovelSpeaking] = useState<boolean>(false);
  const [isAudiobookPlayerOpen, setIsAudiobookPlayerOpen] = useState<boolean>(false);
  const [novelRate, setNovelRate] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('resona_novel_rate');
      return saved ? Math.min(2.0, Math.max(0.7, parseFloat(saved))) : 1.0;
    } catch {
      return 1.0;
    }
  });
  const [novelPitch, setNovelPitch] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('resona_novel_pitch');
      return saved ? Math.min(1.5, Math.max(0.7, parseFloat(saved))) : 1.0;
    } catch {
      return 1.0;
    }
  });
  const [novelVolume, setNovelVolume] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('resona_novel_volume');
      return saved !== null ? Math.min(100, Math.max(0, parseInt(saved, 10) || 0)) : 100;
    } catch {
      return 100;
    }
  });
  const [isNovelMuted, setIsNovelMuted] = useState<boolean>(false);
  const [appliedNovelVolume, setAppliedNovelVolume] = useState<number>(() =>
    novelVolume / 100
  );
  const [novelVoiceURI, setNovelVoiceURI] = useState<string>(() => {
    try {
      return localStorage.getItem('resona_novel_voice_uri') || '';
    } catch {
      return '';
    }
  });
  const [autoNextEpisode, setAutoNextEpisode] = useState<boolean>(true);
  const [sleepTimerMode, setSleepTimerMode] = useState<'off' | '5' | '15' | '30' | 'chapter'>('off');

  useEffect(() => {
    try {
      localStorage.setItem('resona_novel_rate', String(novelRate));
    } catch {}
  }, [novelRate]);

  useEffect(() => {
    try {
      localStorage.setItem('resona_novel_pitch', String(novelPitch));
    } catch {}
  }, [novelPitch]);

  useEffect(() => {
    try {
      localStorage.setItem('resona_novel_volume', String(novelVolume));
    } catch {}
  }, [novelVolume]);

  // Debounce volume changes slightly while dragging slider so narration doesn't stutter
  useEffect(() => {
    const targetVol = isNovelMuted ? 0 : Math.max(0, Math.min(1, novelVolume / 100));
    if (isNovelMuted) {
      setAppliedNovelVolume(0);
      return;
    }
    const timer = window.setTimeout(() => {
      setAppliedNovelVolume(targetVol);
    }, 150);
    return () => clearTimeout(timer);
  }, [novelVolume, isNovelMuted]);

  useEffect(() => {
    try {
      localStorage.setItem('resona_novel_voice_uri', novelVoiceURI);
    } catch {}
  }, [novelVoiceURI]);

  const [savedLikedTracks, setSavedLikedTracks] = useState<Track[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('resona_liked_tracks');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  const [likedTrackIds, setLikedTrackIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const ids = new Set<string>();
      const saved = localStorage.getItem('resona_liked_track_ids');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          parsed.forEach((id: any) => {
            if (typeof id === 'string' && id) ids.add(id);
          });
        }
      }
      const savedObjs = localStorage.getItem('resona_liked_tracks');
      if (savedObjs) {
        const parsedObjs = JSON.parse(savedObjs);
        if (Array.isArray(parsedObjs)) {
          parsedObjs.forEach((t: any) => {
            if (t && typeof t.id === 'string' && t.id) ids.add(t.id);
          });
        }
      }
      return Array.from(ids);
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('resona_liked_track_ids', JSON.stringify(likedTrackIds));
    } catch {}
  }, [likedTrackIds]);

  useEffect(() => {
    try {
      localStorage.setItem('resona_liked_tracks', JSON.stringify(savedLikedTracks));
    } catch {}
  }, [savedLikedTracks]);

  const [history, setHistory] = useState<Track[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('resona_play_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('resona_play_history', JSON.stringify(history.slice(0, 50)));
    } catch {}
  }, [history]);

  // Modals
  const [isPlayerModalOpen, setIsPlayerModalOpen] = useState(false);
  const [isEqualizerModalOpen, setIsEqualizerModalOpen] = useState(false);
  const [isFeelingModalOpen, setIsFeelingModalOpen] = useState(false);
  const [isWidgetsModalOpen, setIsWidgetsModalOpen] = useState(false);
  const [isImporterOpen, setIsImporterOpen] = useState(false);
  const [isKotlinModalOpen, setIsKotlinModalOpen] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isUpdatePromptOpen, setIsUpdatePromptOpen] = useState(false);
  const [autoStartUpdateInstall, setAutoStartUpdateInstall] = useState(false);
  const [autoUpdateResult, setAutoUpdateResult] = useState<UpdateCheckResult | null>(null);
  const [hasAvailableUpdate, setHasAvailableUpdate] = useState(false);
  const [apkDownloading, setApkDownloading] = useState(false);

  // Automatic update check on startup -> prompt "更新しますか？" if a newer release is available
  useEffect(() => {
    const source = getSavedUpdateSource().trim();
    if (!source || !getAutoCheckUpdate()) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await checkForAppUpdate(source);
        if (!cancelled && res.hasUpdate && !res.error) {
          setAutoUpdateResult(res);
          setHasAvailableUpdate(true);
          setIsUpdatePromptOpen(true);
        }
      } catch {}
    }, 1500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  // Playlist Modals & State
  const [isAddToPlaylistModalOpen, setIsAddToPlaylistModalOpen] = useState(false);
  const [trackToAddToPlaylist, setTrackToAddToPlaylist] = useState<Track | null>(null);
  const [selectedPlaylistForDetail, setSelectedPlaylistForDetail] = useState<Playlist | null>(null);
  const [isPlaylistDetailModalOpen, setIsPlaylistDetailModalOpen] = useState(false);
  const [playlistToast, setPlaylistToast] = useState<string | null>(null);

  const showPlaylistToast = (msg: string) => {
    setPlaylistToast(msg);
    setTimeout(() => {
      setPlaylistToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  // Search State & History
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [youtubeSearchResults, setYoutubeSearchResults] = useState<Track[]>([]);
  const [liveSearchResults, setLiveSearchResults] = useState<Track[]>([]);
  const [liveArchiveResults, setLiveArchiveResults] = useState<Track[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [isSearchingLive, setIsSearchingLive] = useState<boolean>(false);
  const [searchSuggestions, setSearchSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState<boolean>(false);
  const [hasSearched, setHasSearched] = useState<boolean>(false);

  // Artist Profile Modal State
  const [selectedArtist, setSelectedArtist] = useState<Artist | null>(null);
  const [isArtistModalOpen, setIsArtistModalOpen] = useState(false);
  const [searchCategory, setSearchCategory] = useState<'all' | 'tracks' | 'live' | 'artists'>('all');

  const [followedArtists, setFollowedArtists] = useState<Artist[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const result: Artist[] = [];
      const seen = new Set<string>();
      const saved = localStorage.getItem('resona_followed_artists');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          parsed.forEach((a: Artist) => {
            if (a && a.id && !seen.has(a.id)) {
              seen.add(a.id);
              result.push(a);
            }
          });
        }
      }
      // Migrate legacy follow flags for curated artists if present
      CURATED_ARTISTS.forEach((a) => {
        if (!seen.has(a.id) && localStorage.getItem(`resona_artist_follow_${a.id}`) === 'true') {
          seen.add(a.id);
          result.push(a);
        }
      });
      return result;
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('resona_followed_artists', JSON.stringify(followedArtists));
    } catch {}
  }, [followedArtists]);

  const isArtistFollowed = useCallback(
    (artistId: string) => followedArtists.some((a) => a.id === artistId),
    [followedArtists]
  );

  const handleToggleFollowArtist = useCallback((art: Artist) => {
    setFollowedArtists((prev) => {
      const exists = prev.some((a) => a.id === art.id);
      const next = exists
        ? prev.filter((a) => a.id !== art.id)
        : [art, ...prev];
      try {
        localStorage.setItem('resona_followed_artists', JSON.stringify(next));
        localStorage.setItem(`resona_artist_follow_${art.id}`, String(!exists));
      } catch {}
      showPlaylistToast(exists ? `${art.name} のフォローを解除しました` : `${art.name} をフォローしました`);
      return next;
    });
  }, []);

  const handleOpenArtist = useCallback((artistName: string) => {
    setIsPlayerModalOpen(false); // Seamlessly dismiss player modal so artist profile is visible
    const profile = getArtistProfile(artistName, [...tracks, ...youtubeSearchResults]);
    setSelectedArtist(profile);
    setIsArtistModalOpen(true);
  }, [tracks, youtubeSearchResults]);

  const handleOpenFollowedArtist = useCallback((art: Artist) => {
    setIsPlayerModalOpen(false);
    const refreshed = getArtistProfile(art.name, [...tracks, ...youtubeSearchResults]);
    // Keep saved artist identity/artwork while incorporating any newly discovered tracks
    setSelectedArtist({
      ...refreshed,
      id: art.id,
      avatar: art.avatar || refreshed.avatar,
      bannerImage: art.bannerImage || refreshed.bannerImage,
    });
    setIsArtistModalOpen(true);
  }, [tracks, youtubeSearchResults]);

  const handleQuickApkDownload = async (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (apkDownloading) return;
    setApkDownloading(true);
    await downloadVerifiedApk();
    setApkDownloading(false);
  };

  // Equalizer State
  const [eqBands, setEqBands] = useState<EqualizerBands>({
    band60: 4,
    band230: 2,
    band910: 3,
    band3600: 6,
    band14000: 8,
  });
  const [bassBoost, setBassBoost] = useState<number>(50);
  const [spatialAudio, setSpatialAudio] = useState<boolean>(true);
  const [hiResMode, setHiResMode] = useState<boolean>(true);

  // Search History States
  const [searchHistoryTracks, setSearchHistoryTracks] = useState<Track[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('resona_search_history_tracks');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [searchHistoryQueries, setSearchHistoryQueries] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('resona_search_history_queries');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Pocket Mode & Audio Engine State
  const [isPocketModeOpen, setIsPocketModeOpen] = useState(false);
  const [audioEngineMode, setAudioEngineMode] = useState<'native_stream' | 'youtube_embed'>('native_stream');

  const playerRef = useRef<UnifiedAudioEngineRef>(null);

  // Autocomplete suggestions debouncer (300ms + AbortController to keep typing completely lag-free)
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q || q.length < 2) {
      setSearchSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const suggs = await getYouTubeSuggestions(q, controller.signal);
        if (!controller.signal.aborted) {
          setSearchSuggestions(suggs);
        }
      } catch {}
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  // Save Track to Search History
  const saveTrackToSearchHistory = (track: Track) => {
    setSearchHistoryTracks((prev) => {
      const filtered = prev.filter((t) => t.youtubeId !== track.youtubeId);
      const updated = [track, ...filtered].slice(0, 20);
      try {
        localStorage.setItem('resona_search_history_tracks', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // Save Query to Search History
  const saveQueryToSearchHistory = (queryText: string) => {
    if (!queryText.trim()) return;
    setSearchHistoryQueries((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== queryText.toLowerCase());
      const updated = [queryText.trim(), ...filtered].slice(0, 15);
      try {
        localStorage.setItem('resona_search_history_queries', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // Clear Search History
  const clearSearchHistory = () => {
    setSearchHistoryTracks([]);
    setSearchHistoryQueries([]);
    try {
      localStorage.removeItem('resona_search_history_tracks');
      localStorage.removeItem('resona_search_history_queries');
    } catch {}
  };

  // Remove single track from search history
  const removeSearchHistoryTrack = (trackId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSearchHistoryTracks((prev) => {
      const updated = prev.filter((t) => t.id !== trackId && t.youtubeId !== trackId);
      try {
        localStorage.setItem('resona_search_history_tracks', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // Fetch both active YouTube Live streams and archived live VODs
  const fetchLiveAndArchiveTracks = async (q: string) => {
    const [liveRes, archiveRaw] = await Promise.all([
      searchYouTube(q, { liveOnly: true }),
      searchYouTube(`${q} ライブ アーカイブ 配信`),
    ]);
    const liveIds = new Set(liveRes.map((t) => t.youtubeId));
    const archives = archiveRaw
      .filter((t) => {
        if (!t?.youtubeId || liveIds.has(t.youtubeId) || t.isLive) return false;
        return (
          Boolean(t.isLiveArchive) ||
          /配信済み|Streamed/i.test(t.publishedTimeText || '') ||
          ((t.duration || 0) >= 600 &&
            /(ライブ|live|歌枠|生放送|配信|アーカイブ|ツアー|concert|tour)/i.test(t.title || '')) ||
          /(歌枠|アーカイブ|生放送|ライブ配信|live\s*archive)/i.test(t.title || '')
        );
      })
      .map((t) => ({ ...t, isLive: false, isLiveArchive: true }));
    return { liveRes, archives };
  };

  // Execute YouTube Live & Archive Search
  const handleFetchLiveResults = async (queryText?: string) => {
    const q = (queryText !== undefined ? queryText : searchQuery).trim() || '作業用BGM 音楽';
    setIsSearchingLive(true);
    try {
      const { liveRes, archives } = await fetchLiveAndArchiveTracks(q);
      setLiveSearchResults(liveRes);
      setLiveArchiveResults(archives);
    } catch (err) {
      console.error('YouTube live search error:', err);
    } finally {
      setIsSearchingLive(false);
    }
  };

  // Execute YouTube Search
  const handleExecuteSearch = async (queryText?: string) => {
    const q = (queryText !== undefined ? queryText : searchQuery).trim();
    if (!q) return;

    setSearchQuery(q);
    setShowSuggestions(false);
    setIsSearching(true);
    setHasSearched(true);
    setLiveSearchResults([]);
    setLiveArchiveResults([]);
    saveQueryToSearchHistory(q);

    try {
      const [results, liveBundle] = await Promise.all([
        searchYouTube(q),
        searchCategory === 'live'
          ? fetchLiveAndArchiveTracks(q)
          : Promise.resolve<{ liveRes: Track[]; archives: Track[] } | null>(null),
      ]);
      setYoutubeSearchResults(results);
      if (liveBundle) {
        setLiveSearchResults(liveBundle.liveRes);
        setLiveArchiveResults(liveBundle.archives);
      }

      // Register new tracks in the app so they can be queued and liked
      if (results.length > 0) {
        setTracks((prev) => {
          const existingIds = new Set(prev.map((t) => t.youtubeId));
          const newItems = results.filter((t) => !existingIds.has(t.youtubeId));
          return [...prev, ...newItems];
        });
      }
    } catch (err) {
      console.error('YouTube search error:', err);
    } finally {
      setIsSearching(false);
    }
  };

  // Add a YouTube track to current queue
  const handleAddToQueue = (track: Track, e: React.MouseEvent) => {
    e.stopPropagation();
    setQueue((prev) => [...prev, track]);
  };

  const isAudiobookRemoteTarget = Boolean(
    activeNovel &&
      activeChapter &&
      ((isNovelSpeaking && !isPlaying) ||
        !currentTrack ||
        (!isPlaying && (isAudiobookPlayerOpen || activeTab === 'audiobook')))
  );
  const isAudiobookRemoteTargetRef = useRef(isAudiobookRemoteTarget);
  isAudiobookRemoteTargetRef.current = isAudiobookRemoteTarget;
  const activeChapterRef = useRef(activeChapter);
  activeChapterRef.current = activeChapter;
  const activeParagraphIdxRef = useRef(activeParagraphIdx);
  activeParagraphIdxRef.current = activeParagraphIdx;
  const isNovelSpeakingRef = useRef(isNovelSpeaking);
  isNovelSpeakingRef.current = isNovelSpeaking;

  // Synchronize MediaSession API (Lock screen & Bluetooth Earphone Remotes for Music & Audiobook)
  useEffect(() => {
    if (isAudiobookRemoteTarget && activeNovel && activeChapter) {
      const virtualTrack: Track = {
        id: `novel-${activeNovel.id}-${activeChapter.chapterIdx}`,
        title: `📖 ${activeChapter.title}`,
        artist: `${activeNovel.title} • 朗読 (${activeParagraphIdx + 1}/${Math.max(1, activeChapter.paragraphs.length)}段落)`,
        album: 'Super Music オーディオブック',
        duration: Math.max(1, activeChapter.paragraphs.length),
        durationText: '',
        thumbnail: '',
        youtubeId: '',
        genre: 'Audiobook',
        moodTags: [],
        energy: 'low',
      };
      setupMediaSession(
        virtualTrack,
        {
          onPlay: () => setIsNovelSpeaking(true),
          onPause: () => setIsNovelSpeaking(false),
          onNext: () => handleRemoteNovelNext(),
          onPrevious: () => handleRemoteNovelPrev(),
          onSeekForward: () => {
            const ch = activeChapterRef.current;
            if (!ch) return;
            setActiveParagraphIdx((prev) => Math.min(Math.max(0, ch.paragraphs.length - 1), prev + 1));
          },
          onSeekBackward: () => {
            setActiveParagraphIdx((prev) => Math.max(0, prev - 1));
          },
        },
        true
      );
      return;
    }

    setupMediaSession(
      currentTrack,
      {
        onPlay: () => setIsPlaying(true),
        onPause: () => setIsPlaying(false),
        onNext: () => handleNext(),
        onPrevious: () => handlePrevious(),
        onSeekTo: (time) => handleSeek(time),
        onSeekForward: (sec) => handleSeek(currentTimeRef.current + sec),
        onSeekBackward: (sec) => handleSeek(Math.max(0, currentTimeRef.current - sec)),
      },
      hideWidgetThumbnail
    );
  }, [
    isAudiobookRemoteTarget,
    activeNovel,
    activeChapter,
    activeParagraphIdx,
    currentTrack,
    duration,
    queue,
    currentQueueIndex,
    hideWidgetThumbnail,
  ]);

  const repeatModeRef = useRef(repeatMode);
  repeatModeRef.current = repeatMode;
  const lastMediaSessionPosSyncRef = useRef<number>(0);

  useEffect(() => {
    const anyPlaying = isPlaying || isNovelSpeaking;
    updateMediaSessionPlaybackState(anyPlaying ? 'playing' : 'paused');
    if (anyPlaying) {
      startBackgroundAudioKeepAlive();
    } else {
      stopBackgroundAudioKeepAlive();
    }
  }, [isPlaying, isNovelSpeaking]);

  // Keyboard Shortcuts for Headphone Remote Simulator
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      } else if (e.code === 'ArrowRight' && e.shiftKey) {
        handleNext();
      } else if (e.code === 'ArrowLeft' && e.shiftKey) {
        handlePrevious();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [queue, currentQueueIndex]);

  // Track selection handler
  const playTrack = useCallback(
    (track: Track, newQueue?: Track[], moodContext?: MoodId) => {
      pendingMainSeekRef.current = null;
      setCurrentTrack(track);
      setIsPlaying(true);
      currentTimeRef.current = 0;
      playbackClock.resetMain(track.duration);
      setDuration(track.duration);

      if (newQueue) {
        setQueue(newQueue);
        const idx = newQueue.findIndex((t) => t.id === track.id);
        setCurrentQueueIndex(idx !== -1 ? idx : 0);
      } else {
        // Find in current queue or append
        const idx = queue.findIndex((t) => t.id === track.id);
        if (idx !== -1) {
          setCurrentQueueIndex(idx);
        } else {
          setQueue((prev) => [track, ...prev]);
          setCurrentQueueIndex(0);
        }
      }

      if (moodContext) {
        setActiveMood(moodContext);
      }

      // Record listening event in Feeling Learning Engine
      recordMoodListenEvent(moodContext || activeMood, track.id, 'listen');

      // Update user library tracks, history and search history
      setTracks((prev) => {
        if (prev.some((t) => t.id === track.id || (track.youtubeId && t.youtubeId === track.youtubeId))) {
          return prev;
        }
        return [track, ...prev].slice(0, 200);
      });
      setHistory((prev) => [track, ...prev.filter((t) => t.id !== track.id)].slice(0, 20));
      saveTrackToSearchHistory(track);
    },
    [queue, activeMood]
  );

  // Play next track
  const handleNext = useCallback(() => {
    if (queue.length === 0) return;

    if (repeatModeRef.current === 'one' && currentTrack) {
      currentTimeRef.current = 0;
      playbackClock.resetMain(currentTrack.duration);
      setIsPlaying(true);
      playerRef.current?.seekTo(0);
      playerRef.current?.replay();
      return;
    }

    const nextIndex = currentQueueIndex + 1;
    if (nextIndex < queue.length) {
      setCurrentQueueIndex(nextIndex);
      setCurrentTrack(queue[nextIndex]);
      currentTimeRef.current = 0;
      playbackClock.resetMain(queue[nextIndex].duration);
      setDuration(queue[nextIndex].duration);
      setIsPlaying(true);
    } else if (repeatModeRef.current === 'all') {
      // Loop back to start of queue
      setCurrentQueueIndex(0);
      currentTimeRef.current = 0;
      playbackClock.resetMain(queue[0].duration);
      setIsPlaying(true);
      if (queue[0].id === currentTrack?.id) {
        // If queue has 1 track or first track is current, force replay from 0s
        playerRef.current?.seekTo(0);
        playerRef.current?.replay();
      } else {
        setCurrentTrack(queue[0]);
        setDuration(queue[0].duration);
      }
    } else {
      setIsPlaying(false);
    }
  }, [queue, currentQueueIndex, currentTrack]);

  // Play previous track
  const handlePrevious = useCallback(() => {
    if (currentTimeRef.current > 3) {
      // Seek back to start of current song if past 3 seconds
      handleSeek(0);
      return;
    }
    const prevIndex = currentQueueIndex - 1;
    if (prevIndex >= 0) {
      setCurrentQueueIndex(prevIndex);
      setCurrentTrack(queue[prevIndex]);
      currentTimeRef.current = 0;
      playbackClock.resetMain(queue[prevIndex].duration);
      setDuration(queue[prevIndex].duration);
      setIsPlaying(true);
    } else {
      handleSeek(0);
    }
  }, [currentQueueIndex, queue]);

  // Seek handler
  const handleSeek = (seconds: number) => {
    currentTimeRef.current = seconds;
    playbackClock.updateMain(seconds, duration || currentTrack?.duration || 0);
    playerRef.current?.seekTo(seconds);
    updateMediaSessionPosition(seconds, duration || currentTrack?.duration || 0);
  };

  // Track finished
  const handleTrackEnded = useCallback(() => {
    if (currentTrack) {
      // Reward completion in Mood Learning Engine
      recordMoodListenEvent(activeMood, currentTrack.id, 'complete');
    }
    if (repeatModeRef.current === 'one' && currentTrack) {
      currentTimeRef.current = 0;
      playbackClock.resetMain(currentTrack.duration);
      setIsPlaying(true);
      playerRef.current?.seekTo(0);
      playerRef.current?.replay();
      return;
    }
    handleNext();
  }, [currentTrack, activeMood, handleNext]);

  // Shuffle toggle
  const handleToggleShuffle = () => {
    if (shuffleMode === 'off') {
      // Turn on Human Shuffle (recommended)
      setShuffleMode('human');
      const shuffled = humanRandomShuffle(queue, currentTrack?.id);
      setQueue(shuffled);
      if (currentTrack) {
        const idx = shuffled.findIndex((t) => t.id === currentTrack.id);
        setCurrentQueueIndex(idx !== -1 ? idx : 0);
      }
    } else if (shuffleMode === 'human') {
      // Switch to standard Fisher-Yates
      setShuffleMode('standard');
      const standard = standardFisherYatesShuffle(queue);
      setQueue(standard);
      if (currentTrack) {
        const idx = standard.findIndex((t) => t.id === currentTrack.id);
        setCurrentQueueIndex(idx !== -1 ? idx : 0);
      }
    } else {
      // Turn off
      setShuffleMode('off');
    }
  };

  // Repeat toggle
  const handleToggleRepeat = () => {
    if (repeatMode === 'off') setRepeatMode('all');
    else if (repeatMode === 'all') setRepeatMode('one');
    else setRepeatMode('off');
  };

  const isTrackLiked = useCallback(
    (track: Track | null | undefined): boolean => {
      if (!track) return false;
      if (likedTrackIds.includes(track.id)) return true;
      return savedLikedTracks.some(
        (t) => t.id === track.id || (Boolean(track.youtubeId) && t.youtubeId === track.youtubeId)
      );
    },
    [likedTrackIds, savedLikedTracks]
  );

  // Unified bullet-proof Like toggle: persists full Track object synchronously to localStorage
  // so liked songs NEVER disappear even when resona_user_tracks exceeds 200 items or app closes immediately.
  const toggleLikeTrack = useCallback(
    (trackOrId: Track | string) => {
      const targetId = typeof trackOrId === 'string' ? trackOrId : trackOrId.id;
      const findTrackObj = (): Track | undefined => {
        if (typeof trackOrId !== 'string') return trackOrId;
        if (currentTrack && currentTrack.id === targetId) return currentTrack;
        const pools: Track[][] = [
          savedLikedTracks,
          tracks,
          youtubeSearchResults,
          history,
          searchHistoryTracks,
          queue,
          ...playlists.map((p) => p.tracks),
        ];
        for (const pool of pools) {
          const found = pool.find((t) => t && t.id === targetId);
          if (found) return found;
        }
        return undefined;
      };

      const trackObj = findTrackObj();
      const targetYoutubeId = trackObj?.youtubeId || '';

      const matchesTarget = (t: Track) =>
        t.id === targetId || (Boolean(targetYoutubeId) && t.youtubeId === targetYoutubeId);

      const currentlyLiked =
        likedTrackIds.includes(targetId) || savedLikedTracks.some(matchesTarget);

      if (currentlyLiked) {
        const nextIds = likedTrackIds.filter(
          (id) =>
            id !== targetId &&
            !(
              targetYoutubeId &&
              savedLikedTracks.some((t) => t.id === id && t.youtubeId === targetYoutubeId)
            )
        );
        const nextSaved = savedLikedTracks.filter((t) => !matchesTarget(t));
        setLikedTrackIds(nextIds);
        setSavedLikedTracks(nextSaved);
        try {
          localStorage.setItem('resona_liked_track_ids', JSON.stringify(nextIds));
          localStorage.setItem('resona_liked_tracks', JSON.stringify(nextSaved));
        } catch {}
      } else {
        const nextIds = likedTrackIds.includes(targetId)
          ? likedTrackIds
          : [targetId, ...likedTrackIds];
        const nextSaved = trackObj
          ? [trackObj, ...savedLikedTracks.filter((t) => !matchesTarget(t))]
          : savedLikedTracks;
        setLikedTrackIds(nextIds);
        setSavedLikedTracks(nextSaved);
        if (trackObj) {
          setTracks((prev) => [
            trackObj,
            ...prev.filter((t) => !matchesTarget(t)),
          ].slice(0, 200));
          recordMoodListenEvent(activeMood, trackObj.id, 'like');
        }
        try {
          localStorage.setItem('resona_liked_track_ids', JSON.stringify(nextIds));
          localStorage.setItem('resona_liked_tracks', JSON.stringify(nextSaved));
        } catch {}
      }
    },
    [
      currentTrack,
      likedTrackIds,
      savedLikedTracks,
      tracks,
      youtubeSearchResults,
      history,
      searchHistoryTracks,
      queue,
      playlists,
      activeMood,
    ]
  );

  // Like track toggle (for current playing track)
  const handleToggleLike = () => {
    if (!currentTrack) return;
    toggleLikeTrack(currentTrack);
  };

  // Quick Mood Play (uses user's tracks if available, otherwise searches YouTube live)
  const handleQuickMoodPlay = (moodId: MoodId) => {
    setActiveMood(moodId);
    const recommended = recommendTracksByMood(tracks, moodId);
    if (recommended.length > 0) {
      const recTracks = recommended.map((r) => r.track);
      playTrack(recTracks[0], recTracks, moodId);
      return;
    }
    const moodQueryMap: Record<MoodId, string> = {
      chill: 'リラックス チル 音楽',
      focus: '作業用 集中 BGM',
      motivate: 'テンション上がる曲 J-POP',
      drive: 'ドライブ 音楽 ヒット曲',
      emotional: '切ない エモい 邦楽',
      sleep: '睡眠用 リラックス BGM',
      party: '盛り上がる 人気ヒット曲',
    };
    setActiveTab('search');
    handleExecuteSearch(moodQueryMap[moodId] || '人気曲');
  };

  // Playlist Handlers
  const handleOpenAddToPlaylist = useCallback((track: Track, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setTrackToAddToPlaylist(track);
    setIsAddToPlaylistModalOpen(true);
  }, []);

  const handleToggleTrackInPlaylist = useCallback((playlistId: string, track: Track) => {
    setPlaylists((prev) => {
      return prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const exists = pl.tracks.some(
          (t) => t.id === track.id || t.youtubeId === track.youtubeId
        );
        let updatedTracks: Track[];
        if (exists) {
          updatedTracks = pl.tracks.filter(
            (t) => t.id !== track.id && t.youtubeId !== track.youtubeId
          );
          showPlaylistToast(`「${pl.title}」から削除しました`);
        } else {
          updatedTracks = [...pl.tracks, track];
          showPlaylistToast(`「${pl.title}」に追加しました`);
        }
        const updatedPlaylist = { ...pl, tracks: updatedTracks };
        setSelectedPlaylistForDetail((cur) =>
          cur && cur.id === playlistId ? updatedPlaylist : cur
        );
        return updatedPlaylist;
      });
    });
  }, []);

  const handleCreatePlaylistAndAdd = useCallback((title: string, track?: Track) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const newPlaylist: Playlist = {
      id: `playlist-custom-${Date.now()}`,
      title: trimmed,
      description: 'マイプレイリスト',
      coverImage: track?.thumbnail || '',
      tracks: track ? [track] : [],
      createdAt: Date.now(),
      isCurated: false,
    };
    setPlaylists((prev) => [newPlaylist, ...prev]);
    showPlaylistToast(track ? `「${trimmed}」を作成し曲を追加しました` : `プレイリスト「${trimmed}」を作成しました`);
  }, []);

  const handleRemoveTrackFromPlaylist = useCallback((playlistId: string, trackId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const updatedTracks = pl.tracks.filter((t) => t.id !== trackId);
        const updated = { ...pl, tracks: updatedTracks };
        setSelectedPlaylistForDetail((cur) =>
          cur && cur.id === playlistId ? updated : cur
        );
        return updated;
      })
    );
    showPlaylistToast('プレイリストから削除しました');
  }, []);

  const handleDeletePlaylist = useCallback((playlistId: string) => {
    setPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
    setSelectedPlaylistForDetail((cur) => (cur && cur.id === playlistId ? null : cur));
    setIsPlaylistDetailModalOpen(false);
    showPlaylistToast('プレイリストを削除しました');
  }, []);

  const handleOpenPlaylistDetail = useCallback((playlist: Playlist) => {
    setSelectedPlaylistForDetail(playlist);
    setIsPlaylistDetailModalOpen(true);
  }, []);

  // Playlist Click & Play
  const handlePlayPlaylist = (playlist: Playlist) => {
    if (playlist.tracks.length > 0) {
      let finalQueue = [...playlist.tracks];
      if (shuffleMode === 'human') {
        finalQueue = humanRandomShuffle(finalQueue);
      }
      playTrack(finalQueue[0], finalQueue);
    }
  };

  const handlePlayAllInPlaylist = (playlist: Playlist) => {
    if (playlist.tracks.length > 0) {
      playTrack(playlist.tracks[0], playlist.tracks);
    }
  };

  const handleShufflePlayPlaylist = (playlist: Playlist) => {
    if (playlist.tracks.length > 0) {
      const shuffled = humanRandomShuffle(playlist.tracks);
      playTrack(shuffled[0], shuffled);
    }
  };

  // Import handlers
  const handleImportPlaylist = (newPl: Playlist) => {
    setPlaylists((prev) => [newPl, ...prev]);
    // Add any new tracks to general track library
    setTracks((prev) => {
      const existingIds = new Set(prev.map((t) => t.youtubeId));
      const additions = newPl.tracks.filter((t) => !existingIds.has(t.youtubeId));
      return [...prev, ...additions];
    });
    handlePlayPlaylist(newPl);
  };

  const handleImportSingleTrack = (newTrack: Track) => {
    setTracks((prev) => [newTrack, ...prev]);
    playTrack(newTrack);
  };

  // ===== Deck B (Simultaneous 2nd Music Track) Handlers =====
  const handleSelectSubTrack = useCallback((track: Track) => {
    pendingSubSeekRef.current = null;
    setSubTrack(track);
    setIsSubPlaying(true);
    playbackClock.resetSub(track.duration);
    showPlaylistToast(`Deck Bで同時再生: ${track.title}`);
  }, []);

  const handleClearSubTrack = useCallback(() => {
    pendingSubSeekRef.current = null;
    setIsSubPlaying(false);
    setSubTrack(null);
    playbackClock.resetSub(0);
  }, []);

  // ===== Deck C (Simultaneous 3rd Music Track) Handlers =====
  const handleSelectSubTrack2 = useCallback((track: Track) => {
    pendingSub2SeekRef.current = null;
    setSubTrack2(track);
    setIsSubPlaying2(true);
    playbackClock.resetSub2(track.duration);
    showPlaylistToast(`Deck Cで同時再生: ${track.title}`);
  }, []);

  const handleClearSubTrack2 = useCallback(() => {
    pendingSub2SeekRef.current = null;
    setIsSubPlaying2(false);
    setSubTrack2(null);
    playbackClock.resetSub2(0);
  }, []);

  // Smart quick-add from track rows: fills Deck B first, then Deck C, else replaces Deck B
  const handleAddToSimultaneousDeck = useCallback(
    (track: Track) => {
      if (!subTrack) {
        handleSelectSubTrack(track);
      } else if (!subTrack2) {
        handleSelectSubTrack2(track);
      } else {
        handleSelectSubTrack(track);
      }
    },
    [subTrack, subTrack2, handleSelectSubTrack, handleSelectSubTrack2]
  );

  // Swap Deck A (Main) and Deck B (Sub) while preserving playback positions
  const handleSwapMainAndSub = useCallback(() => {
    const oldMain = currentTrack;
    const oldSub = subTrack;
    if (!oldMain && !oldSub) return;

    const oldMainPlaying = isPlaying;
    const oldSubPlaying = isSubPlaying;
    const oldMainPos =
      oldMain && !oldMain.isLive
        ? Math.floor(playbackClock.getMainSnapshot().currentTime || currentTimeRef.current || 0)
        : 0;
    const oldSubPos =
      oldSub && !oldSub.isLive
        ? Math.floor(playbackClock.getSubSnapshot().currentTime || 0)
        : 0;

    pendingMainSeekRef.current =
      oldSub && oldSubPos > 2 ? { youtubeId: oldSub.youtubeId, seconds: oldSubPos } : null;
    pendingSubSeekRef.current =
      oldMain && oldMainPos > 2 ? { youtubeId: oldMain.youtubeId, seconds: oldMainPos } : null;

    setCurrentTrack(oldSub);
    setIsPlaying(Boolean(oldSub && oldSubPlaying));
    setSubTrack(oldMain);
    setIsSubPlaying(Boolean(oldMain && oldMainPlaying));

    currentTimeRef.current = oldSubPos;
    setDuration(oldSub?.duration || 0);
    playbackClock.resetMain(oldSub?.duration || 0);
    if (oldSub && oldSubPos > 0) {
      playbackClock.updateMain(oldSubPos, oldSub.duration || 0);
    }
    playbackClock.resetSub(oldMain?.duration || 0);
    if (oldMain && oldMainPos > 0) {
      playbackClock.updateSub(oldMainPos, oldMain.duration || 0);
    }

    if (oldSub) {
      setQueue((prev) => {
        const idx = prev.findIndex((t) => t.id === oldSub.id || t.youtubeId === oldSub.youtubeId);
        if (idx !== -1) {
          setCurrentQueueIndex(idx);
          return prev;
        }
        const nextQueue = [oldSub, ...prev];
        setCurrentQueueIndex(0);
        return nextQueue;
      });
    }

    if (oldMain && oldSub) {
      showPlaylistToast(`メインを「${oldSub.title}」に入れ替えました`);
    } else if (oldSub) {
      showPlaylistToast(`メイン曲に切り替えました: ${oldSub.title}`);
    } else if (oldMain) {
      showPlaylistToast(`Deck Bへ移動しました: ${oldMain.title}`);
    }
  }, [currentTrack, subTrack, isPlaying, isSubPlaying]);

  // Swap Deck A (Main) and Deck C (Sub 2) while preserving playback positions
  const handleSwapMainAndSub2 = useCallback(() => {
    const oldMain = currentTrack;
    const oldSub2 = subTrack2;
    if (!oldMain && !oldSub2) return;

    const oldMainPlaying = isPlaying;
    const oldSub2Playing = isSubPlaying2;
    const oldMainPos =
      oldMain && !oldMain.isLive
        ? Math.floor(playbackClock.getMainSnapshot().currentTime || currentTimeRef.current || 0)
        : 0;
    const oldSub2Pos =
      oldSub2 && !oldSub2.isLive
        ? Math.floor(playbackClock.getSub2Snapshot().currentTime || 0)
        : 0;

    pendingMainSeekRef.current =
      oldSub2 && oldSub2Pos > 2 ? { youtubeId: oldSub2.youtubeId, seconds: oldSub2Pos } : null;
    pendingSub2SeekRef.current =
      oldMain && oldMainPos > 2 ? { youtubeId: oldMain.youtubeId, seconds: oldMainPos } : null;

    setCurrentTrack(oldSub2);
    setIsPlaying(Boolean(oldSub2 && oldSub2Playing));
    setSubTrack2(oldMain);
    setIsSubPlaying2(Boolean(oldMain && oldMainPlaying));

    currentTimeRef.current = oldSub2Pos;
    setDuration(oldSub2?.duration || 0);
    playbackClock.resetMain(oldSub2?.duration || 0);
    if (oldSub2 && oldSub2Pos > 0) {
      playbackClock.updateMain(oldSub2Pos, oldSub2.duration || 0);
    }
    playbackClock.resetSub2(oldMain?.duration || 0);
    if (oldMain && oldMainPos > 0) {
      playbackClock.updateSub2(oldMainPos, oldMain.duration || 0);
    }

    if (oldSub2) {
      setQueue((prev) => {
        const idx = prev.findIndex((t) => t.id === oldSub2.id || t.youtubeId === oldSub2.youtubeId);
        if (idx !== -1) {
          setCurrentQueueIndex(idx);
          return prev;
        }
        const nextQueue = [oldSub2, ...prev];
        setCurrentQueueIndex(0);
        return nextQueue;
      });
    }

    if (oldMain && oldSub2) {
      showPlaylistToast(`メインを「${oldSub2.title}」に入れ替えました`);
    } else if (oldSub2) {
      showPlaylistToast(`メイン曲に切り替えました: ${oldSub2.title}`);
    } else if (oldMain) {
      showPlaylistToast(`Deck Cへ移動しました: ${oldMain.title}`);
    }
  }, [currentTrack, subTrack2, isPlaying, isSubPlaying2]);

  // ===== Audiobook (Narou / Kakuyomu) Handlers & TTS Engine =====
  const handleSaveBook = useCallback((work: NovelWork) => {
    setBookshelf((prev) => {
      const idx = prev.findIndex((b) => b.id === work.id);
      if (idx >= 0) {
        const existing = prev[idx];
        const next = [...prev];
        next[idx] = {
          ...existing,
          ...work,
          lastReadChapterIdx: work.lastReadChapterIdx ?? existing.lastReadChapterIdx,
          lastReadParagraphIdx: work.lastReadParagraphIdx ?? existing.lastReadParagraphIdx,
          updatedAt: Date.now(),
        };
        return next;
      }
      return [{ ...work, updatedAt: Date.now() }, ...prev].slice(0, 60);
    });
    showPlaylistToast(`本棚に保存しました: ${work.title}`);
  }, []);

  const handleRemoveBook = useCallback((workId: string) => {
    setBookshelf((prev) => prev.filter((b) => b.id !== workId));
    showPlaylistToast('本棚から削除しました');
  }, []);

  const handleLoadWorkPage = useCallback(async (work: NovelWork, page: number) => {
    try {
      const loaded = await fetchNovelWork(work.url, page);
      setActiveNovel((prev) =>
        prev && prev.id === work.id
          ? {
              ...prev,
              ...loaded,
              lastReadChapterIdx: prev.lastReadChapterIdx ?? work.lastReadChapterIdx,
              lastReadParagraphIdx: prev.lastReadParagraphIdx ?? work.lastReadParagraphIdx,
            }
          : prev
      );
      setBookshelf((prev) =>
        prev.map((b) =>
          b.id === work.id
            ? {
                ...b,
                ...loaded,
                lastReadChapterIdx: b.lastReadChapterIdx ?? work.lastReadChapterIdx,
                lastReadParagraphIdx: b.lastReadParagraphIdx ?? work.lastReadParagraphIdx,
              }
            : b
        )
      );
    } catch (err) {
      console.warn('Failed to load novel work page:', err);
      showPlaylistToast('目次ページの読み込みに失敗しました');
    }
  }, []);

  const novelChapterLoadingRef = useRef<boolean>(false);
  const novelPrefetchAbortRef = useRef<AbortController | null>(null);

  const handleStartNovelChapter = useCallback(
    async (work: NovelWork, chapterIdx: number, startParagraphIdx = 0, autoPlay = true) => {
      if (novelChapterLoadingRef.current) return;
      const chapterMeta =
        work.chapters.find((c) => c.index === chapterIdx) || work.chapters[chapterIdx];
      if (!chapterMeta) {
        showPlaylistToast('指定されたエピソードが見つかりません');
        return;
      }

      novelChapterLoadingRef.current = true;
      novelTts.stop();
      setIsNovelSpeaking(false);
      setActiveNovel(work);
      setIsAudiobookPlayerOpen(true);

      try {
        const content = await fetchNovelChapter(chapterMeta.url, work.id);
        const enriched: NovelChapterContent = {
          ...content,
          workId: work.id,
          source: work.source,
          chapterIdx,
          title: content.title || chapterMeta.title,
        };
        const safeIdx = Math.max(0, Math.min(startParagraphIdx, Math.max(0, enriched.paragraphs.length - 1)));
        setActiveChapter(enriched);
        setActiveParagraphIdx(safeIdx);

        // Auto-save reading progress to bookshelf and activeNovel using NovelWork's canonical keys
        const updatedMeta = {
          lastReadChapterIdx: chapterIdx,
          lastReadParagraphIdx: safeIdx,
          updatedAt: Date.now(),
        };
        setActiveNovel((prev) => (prev ? { ...prev, ...updatedMeta } : { ...work, ...updatedMeta }));
        setBookshelf((prev) => {
          const exists = prev.some((b) => b.id === work.id);
          if (exists) {
            return prev.map((b) => (b.id === work.id ? { ...b, ...work, ...updatedMeta } : b));
          }
          return [{ ...work, ...updatedMeta }, ...prev].slice(0, 60);
        });

        if (autoPlay && enriched.paragraphs.length > 0) {
          setIsNovelSpeaking(true);
        }

        // Background auto-prefetch next 5 chapters into IndexedDB for offline subway/tunnel continuity
        try {
          novelPrefetchAbortRef.current?.abort();
          const controller = new AbortController();
          novelPrefetchAbortRef.current = controller;
          prefetchNovelChapters(work, chapterIdx + 1, 5, fetchNovelChapter, undefined, controller.signal).catch(
            () => {}
          );
        } catch {}
      } catch (err) {
        console.warn('Failed to load novel chapter:', err);
        showPlaylistToast('エピソード本文の読み込みに失敗しました');
      } finally {
        novelChapterLoadingRef.current = false;
      }
    },
    []
  );

  const handleRemoteNovelPrev = useCallback(() => {
    const ch = activeChapterRef.current;
    const work = activeNovelRef.current;
    if (!ch) return;
    if (activeParagraphIdxRef.current > 0) {
      setActiveParagraphIdx((prev) => Math.max(0, prev - 1));
    } else if (work && ch.chapterIdx > 0) {
      handleStartNovelChapter(work, ch.chapterIdx - 1, 0, isNovelSpeakingRef.current);
    }
  }, [handleStartNovelChapter]);

  const handleRemoteNovelNext = useCallback(() => {
    const ch = activeChapterRef.current;
    const work = activeNovelRef.current;
    if (!ch || !work) return;
    if (ch.chapterIdx + 1 < work.totalChapters) {
      handleStartNovelChapter(work, ch.chapterIdx + 1, 0, isNovelSpeakingRef.current);
    }
  }, [handleStartNovelChapter]);

  // Persist reading paragraph progress in bookshelf and activeNovel
  useEffect(() => {
    if (!activeNovel || !activeChapter) return;
    setBookshelf((prev) =>
      prev.map((b) =>
        b.id === activeNovel.id
          ? {
              ...b,
              lastReadChapterIdx: activeChapter.chapterIdx,
              lastReadParagraphIdx: activeParagraphIdx,
              updatedAt: Date.now(),
            }
          : b
      )
    );
  }, [activeNovel?.id, activeChapter?.chapterIdx, activeParagraphIdx]);

  // Continuous Paragraph-by-Paragraph TTS Narration Engine
  const activeNovelRef = useRef(activeNovel);
  activeNovelRef.current = activeNovel;
  const autoNextEpisodeRef = useRef(autoNextEpisode);
  autoNextEpisodeRef.current = autoNextEpisode;
  const sleepTimerModeRef = useRef(sleepTimerMode);
  sleepTimerModeRef.current = sleepTimerMode;

  useEffect(() => {
    if (!isNovelSpeaking || !activeChapter) {
      novelTts.stop();
      return;
    }

    const paragraphs = activeChapter.paragraphs;
    if (!paragraphs || paragraphs.length === 0) {
      setIsNovelSpeaking(false);
      return;
    }

    const text = paragraphs[activeParagraphIdx];
    if (text === undefined) {
      setIsNovelSpeaking(false);
      return;
    }

    let cancelled = false;
    novelTts.speak(text, {
      rate: novelRate,
      pitch: novelPitch,
      volume: appliedNovelVolume,
      voiceURI: novelVoiceURI || undefined,
      onEnd: () => {
        if (cancelled) return;
        const nextIdx = activeParagraphIdx + 1;
        if (nextIdx < paragraphs.length) {
          setActiveParagraphIdx(nextIdx);
        } else if (sleepTimerModeRef.current === 'chapter') {
          setIsNovelSpeaking(false);
          setSleepTimerMode('off');
          showPlaylistToast('話末スリープタイマーで朗読を停止しました');
        } else if (
          autoNextEpisodeRef.current &&
          activeNovelRef.current &&
          activeChapter.chapterIdx + 1 < activeNovelRef.current.chapters.length
        ) {
          handleStartNovelChapter(activeNovelRef.current, activeChapter.chapterIdx + 1, 0, true);
        } else {
          setIsNovelSpeaking(false);
        }
      },
    });

    return () => {
      cancelled = true;
      novelTts.stop();
    };
  }, [
    isNovelSpeaking,
    activeChapter,
    activeParagraphIdx,
    novelRate,
    novelPitch,
    appliedNovelVolume,
    novelVoiceURI,
    handleStartNovelChapter,
  ]);

  // Audiobook Sleep Timer (5 / 15 / 30 min)
  useEffect(() => {
    if (!isNovelSpeaking) return;
    if (sleepTimerMode !== '5' && sleepTimerMode !== '15' && sleepTimerMode !== '30') return;
    const ms = Number(sleepTimerMode) * 60 * 1000;
    const timer = setTimeout(() => {
      novelTts.stop();
      setIsNovelSpeaking(false);
      setSleepTimerMode('off');
      showPlaylistToast(`スリープタイマー（${sleepTimerMode}分）で朗読を停止しました`);
    }, ms);
    return () => clearTimeout(timer);
  }, [sleepTimerMode, isNovelSpeaking]);

  // Android Native Back Button & Widget Controls Bridge
  useEffect(() => {
    // 1. Android Hardware Back Button Handler
    (window as any).onResonaBackPressed = () => {
      if (isUpdatePromptOpen) {
        setIsUpdatePromptOpen(false);
        return true;
      }
      if (isUpdateModalOpen) {
        setIsUpdateModalOpen(false);
        return true;
      }
      if (isMixerOpen) {
        setIsMixerOpen(false);
        return true;
      }
      if (isAudiobookPlayerOpen) {
        setIsAudiobookPlayerOpen(false);
        return true;
      }
      if (isAddToPlaylistModalOpen) {
        setIsAddToPlaylistModalOpen(false);
        return true;
      }
      if (isPlaylistDetailModalOpen) {
        setIsPlaylistDetailModalOpen(false);
        return true;
      }
      if (isArtistModalOpen) {
        setIsArtistModalOpen(false);
        return true;
      }
      if (isPlayerModalOpen) {
        setIsPlayerModalOpen(false);
        return true;
      }
      if (isEqualizerModalOpen) {
        setIsEqualizerModalOpen(false);
        return true;
      }
      if (isFeelingModalOpen) {
        setIsFeelingModalOpen(false);
        return true;
      }
      if (isWidgetsModalOpen) {
        setIsWidgetsModalOpen(false);
        return true;
      }
      if (isKotlinModalOpen) {
        setIsKotlinModalOpen(false);
        return true;
      }
      if (isPocketModeOpen) {
        setIsPocketModeOpen(false);
        return true;
      }
      if (isImporterOpen) {
        setIsImporterOpen(false);
        return true;
      }
      if (activeTab !== 'home') {
        setActiveTab('home');
        return true;
      }
      return false; // Tells Android to move task to back / minimize
    };

    // 2. Android Widget / Notification / Lockscreen / Earphone Remote Action Handlers
    (window as any).onResonaPlayPause = () => {
      if (isAudiobookRemoteTargetRef.current) {
        setIsNovelSpeaking((prev) => !prev);
      } else {
        setIsPlaying((prev) => !prev);
      }
    };
    (window as any).onResonaPlay = () => {
      if (isAudiobookRemoteTargetRef.current) {
        setIsNovelSpeaking(true);
      } else {
        setIsPlaying(true);
      }
    };
    (window as any).onResonaPause = () => {
      if (isAudiobookRemoteTargetRef.current) {
        setIsNovelSpeaking(false);
      } else {
        setIsPlaying(false);
      }
    };
    (window as any).onResonaNext = () => {
      if (isAudiobookRemoteTargetRef.current) {
        handleRemoteNovelNext();
      } else {
        handleNext();
      }
    };
    (window as any).onResonaPrev = () => {
      if (isAudiobookRemoteTargetRef.current) {
        handleRemoteNovelPrev();
      } else {
        handlePrevious();
      }
    };
    (window as any).onResonaSeekTo = (seconds: number) => {
      if (typeof seconds === 'number' && Number.isFinite(seconds)) {
        if (isAudiobookRemoteTargetRef.current && activeChapterRef.current) {
          const maxIdx = Math.max(0, activeChapterRef.current.paragraphs.length - 1);
          setActiveParagraphIdx(Math.max(0, Math.min(maxIdx, Math.floor(seconds))));
        } else {
          handleSeek(Math.max(0, seconds));
        }
      }
    };

    return () => {
      delete (window as any).onResonaBackPressed;
      delete (window as any).onResonaPlayPause;
      delete (window as any).onResonaPlay;
      delete (window as any).onResonaPause;
      delete (window as any).onResonaNext;
      delete (window as any).onResonaPrev;
      delete (window as any).onResonaSeekTo;
    };
  }, [
    isUpdatePromptOpen,
    isUpdateModalOpen,
    isMixerOpen,
    isAudiobookPlayerOpen,
    isAddToPlaylistModalOpen,
    isPlaylistDetailModalOpen,
    isPlayerModalOpen,
    isArtistModalOpen,
    isEqualizerModalOpen,
    isFeelingModalOpen,
    isWidgetsModalOpen,
    isKotlinModalOpen,
    isPocketModeOpen,
    isImporterOpen,
    activeTab,
    handleNext,
    handlePrevious,
  ]);

  // Sync current Music or Audiobook state to Android Native MediaSession, Lockscreen & Widget
  useEffect(() => {
    const native = (window as any).ResonaNative;
    if (!native) return;

    try {
      if (isAudiobookRemoteTarget && activeNovel && activeChapter) {
        const title = `📖 ${activeChapter.title}`;
        const total = Math.max(1, activeChapter.paragraphs.length);
        const artist = `${activeNovel.title} • ${activeParagraphIdx + 1}/${total}段落`;
        if (typeof native.updatePlaybackState === 'function') {
          native.updatePlaybackState(
            title,
            artist,
            isNovelSpeaking,
            '',
            total * 1000,
            activeParagraphIdx * 1000,
            true
          );
        } else if (typeof native.updateWidgetState === 'function') {
          native.updateWidgetState(title, artist, isNovelSpeaking);
        }
        return;
      }

      if (currentTrack) {
        if (typeof native.updatePlaybackState === 'function') {
          native.updatePlaybackState(
            currentTrack.title,
            currentTrack.artist,
            isPlaying,
            currentTrack.thumbnail || '',
            Math.round((duration || currentTrack.duration || 210) * 1000),
            Math.round((currentTimeRef.current || 0) * 1000),
            hideWidgetThumbnail
          );
        } else {
          if (typeof native.updateWidgetState === 'function') {
            native.updateWidgetState(currentTrack.title, currentTrack.artist, isPlaying);
          }
          if (typeof native.updateNotification === 'function') {
            native.updateNotification(currentTrack.title, currentTrack.artist);
          }
        }
      }
    } catch (err) {
      console.warn('Native widget sync warning:', err);
    }
  }, [
    isAudiobookRemoteTarget,
    activeNovel,
    activeChapter,
    activeParagraphIdx,
    isNovelSpeaking,
    currentTrack,
    isPlaying,
    duration,
    hideWidgetThumbnail,
  ]);

  // Deferred query so typing in search box stays responsive at 60fps
  const deferredSearchQuery = useDeferredValue(searchQuery);

  // Search Filtering (Defensively safe against missing genres or undefined properties)
  const filteredTracks = useMemo(() => {
    const q = (deferredSearchQuery || '').toLowerCase().trim();
    const g = (selectedGenre || 'All').toLowerCase();
    return tracks.filter((t) => {
      if (!t) return false;
      const matchesQuery =
        !q ||
        (t.title || '').toLowerCase().includes(q) ||
        (t.artist || '').toLowerCase().includes(q) ||
        (t.genre || '').toLowerCase().includes(q);
      const matchesGenre = selectedGenre === 'All' || (t.genre || '').toLowerCase().includes(g);
      return matchesQuery && matchesGenre;
    });
  }, [tracks, deferredSearchQuery, selectedGenre]);

  // Matched Artists Filtering (曲だけでなくアーティストのアカウントを検索可能 - 完全クラッシュ保護)
  const matchedArtists = useMemo(() => {
    try {
      const q = (deferredSearchQuery || '').trim();
      if (!q) return CURATED_ARTISTS;
      return searchArtists(q, [...tracks, ...youtubeSearchResults]);
    } catch (err) {
      console.warn('matchedArtists calculation fallback:', err);
      return CURATED_ARTISTS;
    }
  }, [deferredSearchQuery, tracks, youtubeSearchResults]);

  // ===== YouTube Music Style UI Local State =====
  const [libraryFilter, setLibraryFilter] = useState<'playlists' | 'songs' | 'artists' | 'history'>('playlists');
  const [isCreatingLibraryPlaylist, setIsCreatingLibraryPlaylist] = useState(false);
  const [newLibraryPlaylistTitle, setNewLibraryPlaylistTitle] = useState('');
  const [isDesktopSearchFocused, setIsDesktopSearchFocused] = useState(false);

  const toggleLikeTrackId = (trackId: string) => {
    toggleLikeTrack(trackId);
  };

  const greetingText = (() => {
    const h = new Date().getHours();
    if (h < 5) return 'こんばんは';
    if (h < 11) return 'おはようございます';
    if (h < 18) return 'こんにちは';
    return 'こんばんは';
  })();

  const MOOD_CHIPS: Array<{ id: MoodId; label: string; gradient: string; icon: React.ReactNode; desc: string }> = [
    { id: 'chill', label: 'リラックス', gradient: 'from-indigo-500/70 to-indigo-900/60', icon: <Moon className="w-5 h-5" />, desc: '夜の静けさとメロウな音' },
    { id: 'focus', label: '集中', gradient: 'from-emerald-500/70 to-emerald-900/60', icon: <Brain className="w-5 h-5" />, desc: '作業がはかどるフロー' },
    { id: 'motivate', label: 'エナジー', gradient: 'from-amber-500/70 to-orange-900/60', icon: <Flame className="w-5 h-5" />, desc: '気分を上げるアップテンポ' },
    { id: 'drive', label: 'ドライブ', gradient: 'from-cyan-500/70 to-sky-900/60', icon: <Car className="w-5 h-5" />, desc: '風を感じるグルーヴ' },
    { id: 'emotional', label: '切ない', gradient: 'from-rose-500/70 to-rose-900/60', icon: <Heart className="w-5 h-5" />, desc: '心に沁みる旋律' },
    { id: 'sleep', label: '睡眠', gradient: 'from-slate-500/70 to-slate-900/60', icon: <Moon className="w-5 h-5" />, desc: '眠りへ誘う穏やかな音' },
    { id: 'party', label: 'パーティー', gradient: 'from-fuchsia-500/70 to-purple-900/60', icon: <Sparkles className="w-5 h-5" />, desc: '盛り上がる定番ヒット' },
  ];

  const likedTracks = useMemo(() => {
    const seen = new Set<string>();
    const result: Track[] = [];
    const addUnique = (t: Track) => {
      if (!t) return;
      const key = t.youtubeId || t.id;
      if (seen.has(key)) return;
      seen.add(key);
      result.push(t);
    };
    savedLikedTracks.forEach(addUnique);
    tracks.forEach((t) => {
      if (likedTrackIds.includes(t.id)) addUnique(t);
    });
    history.forEach((t) => {
      if (likedTrackIds.includes(t.id)) addUnique(t);
    });
    return result;
  }, [savedLikedTracks, tracks, history, likedTrackIds]);

  // Quick Picks columns (YouTube Music style: 4 rows per horizontally scrolling column)
  const quickPickColumns = useMemo(() => {
    const cols: Track[][] = [];
    tracks.slice(0, 20).forEach((t, i) => {
      const col = Math.floor(i / 4);
      if (!cols[col]) cols[col] = [];
      cols[col].push(t);
    });
    return cols;
  }, [tracks]);

  const isTrackCurrent = (t: Track) =>
    currentTrack?.id === t.id || (!!currentTrack?.youtubeId && currentTrack.youtubeId === t.youtubeId);

  // Shared YouTube Music style track row
  const renderTrackRow = (
    track: Track,
    idx: number,
    queueList: Track[],
    opts: { showIndex?: boolean; showQueueAdd?: boolean; onRemove?: (e: React.MouseEvent) => void; compact?: boolean } = {}
  ) => {
    const isCurrent = isTrackCurrent(track);
    const isLiked = isTrackLiked(track);
    return (
      <div
        key={`${track.id}-${idx}`}
        onClick={() => playTrack(track, queueList)}
        className={`group flex items-center justify-between gap-2 px-2 py-2 rounded-lg cursor-pointer transition-colors ${
          isCurrent ? 'bg-white/[0.1]' : 'hover:bg-white/[0.06]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {opts.showIndex && (
            <span className="w-5 text-center text-xs font-medium text-neutral-400 tabular-nums shrink-0">
              {idx + 1}
            </span>
          )}
          <div className={`relative ${opts.compact ? 'w-10 h-10' : 'w-12 h-12'} rounded-[4px] overflow-hidden shrink-0 bg-neutral-900`}>
            <img src={track.thumbnail} alt={track.title} className="w-full h-full object-cover" loading="lazy" />
            <div
              className={`absolute inset-0 bg-black/55 flex items-center justify-center transition-opacity ${
                isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              }`}
            >
              {isCurrent && isPlaying ? (
                <div className="h-4 flex items-end gap-[2px]">
                  <span className="w-[3px] bg-white rounded-full eq-bar-1" />
                  <span className="w-[3px] bg-white rounded-full eq-bar-2" />
                  <span className="w-[3px] bg-white rounded-full eq-bar-3" />
                </div>
              ) : (
                <Play className="w-4 h-4 fill-white text-white ml-0.5" />
              )}
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-white truncate flex items-center gap-1.5">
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
            </div>
            <div className="text-xs text-neutral-400 truncate mt-0.5 flex items-center gap-1">
              <span className="truncate">{track.artist}</span>
              {track.viewCountText && (
                <>
                  <span className="text-neutral-600 shrink-0">•</span>
                  <span className="truncate shrink-0 max-w-[110px]">{track.viewCountText}</span>
                </>
              )}
              {!track.viewCountText && track.album && !track.album.includes('YouTube') && (
                <>
                  <span className="text-neutral-600 shrink-0">•</span>
                  <span className="truncate">{track.album}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => toggleLikeTrack(track)}
            className={`w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer ${
              isLiked ? 'text-[#ff0033]' : 'text-neutral-400 hover:text-white hidden sm:flex'
            }`}
            title="お気に入り"
            aria-label="お気に入り"
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleAddToSimultaneousDeck(track);
            }}
            className="w-9 h-9 rounded-full flex items-center justify-center text-neutral-400 hover:text-amber-300 hover:bg-amber-500/15 transition-colors cursor-pointer"
            title={!subTrack ? 'Deck Bで同時再生' : !subTrack2 ? 'Deck Cで同時再生' : 'Deck Bで同時再生'}
            aria-label="同時再生に追加"
          >
            <Layers className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => handleOpenAddToPlaylist(track, e)}
            className="w-9 h-9 rounded-full flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="プレイリストに追加"
            aria-label="プレイリストに追加"
          >
            <ListPlus className="w-[18px] h-[18px]" />
          </button>
          {opts.showQueueAdd && (
            <button
              onClick={(e) => {
                handleAddToQueue(track, e);
                showPlaylistToast('再生キューに追加しました');
              }}
              className="w-9 h-9 rounded-full hidden sm:flex items-center justify-center text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="再生キューに追加"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
          {opts.onRemove && (
            <button
              onClick={opts.onRemove}
              className="w-9 h-9 rounded-full flex items-center justify-center text-neutral-500 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="履歴から削除"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <span className="text-xs text-neutral-500 tabular-nums w-10 text-right hidden md:inline-block">
            {track.durationText || ''}
          </span>
        </div>
      </div>
    );
  };

  // Section shelf header (YouTube Music style)
  const renderShelfHeader = (title: string, subtitle?: string, action?: { label: string; onClick: () => void }) => (
    <div className="flex items-end justify-between gap-3 mb-4">
      <div className="min-w-0">
        {subtitle && <div className="text-xs font-medium text-neutral-400 mb-0.5 uppercase tracking-wider">{subtitle}</div>}
        <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight truncate">{title}</h2>
      </div>
      {action && (
        <button
          onClick={action.onClick}
          className="px-3.5 py-1.5 rounded-full border border-white/20 hover:bg-white/10 text-xs font-semibold text-white transition-colors shrink-0 cursor-pointer"
        >
          {action.label}
        </button>
      )}
    </div>
  );

  // Search suggestions dropdown (shared by mobile & desktop search inputs)
  const renderSuggestionsDropdown = () => {
    if (!showSuggestions || !searchQuery.trim() || (searchSuggestions.length === 0 && matchedArtists.length === 0)) {
      return null;
    }
    return (
      <div className="absolute top-full left-0 right-0 mt-1.5 bg-[#212121] border border-white/[0.1] rounded-xl shadow-2xl overflow-hidden z-50 animate-fade-in max-h-80 overflow-y-auto no-scrollbar py-1.5">
        {matchedArtists.slice(0, 2).map((art) => (
          <div
            key={`suggest-art-${art.id}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setShowSuggestions(false);
              handleOpenArtist(art.name);
            }}
            className="px-4 py-2 hover:bg-white/[0.08] transition-colors cursor-pointer flex items-center gap-3"
          >
            <img src={art.avatar} alt={art.name} className="w-8 h-8 rounded-full object-cover shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-medium text-white truncate">{art.name}</div>
              <div className="text-xs text-neutral-400">アーティスト</div>
            </div>
          </div>
        ))}
        {searchSuggestions.map((suggestion, index) => (
          <div
            key={`sugg-${index}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setActiveTab('search');
              handleExecuteSearch(suggestion);
            }}
            className="px-4 py-2.5 text-sm text-neutral-100 hover:bg-white/[0.08] transition-colors cursor-pointer flex items-center gap-3"
          >
            <Search className="w-4 h-4 text-neutral-400 shrink-0" />
            <span className="truncate">{suggestion}</span>
          </div>
        ))}
      </div>
    );
  };

  const NAV_ITEMS = [
    { id: 'home' as const, label: 'ホーム', icon: Home },
    { id: 'search' as const, label: '検索', icon: Search },
    { id: 'feelings' as const, label: 'フィーリング', icon: Compass },
    { id: 'audiobook' as const, label: '朗読', icon: BookOpen },
    { id: 'library' as const, label: 'ライブラリ', icon: Library },
  ];

  const topArtistResult = hasSearched && searchQuery.trim() ? matchedArtists[0] : undefined;

  return (
    <div className="min-h-screen bg-[#030303] text-white flex font-sans selection:bg-[#ff0033]/30 selection:text-white">
      {/* ===== DESKTOP SIDEBAR (YouTube Music Guide) ===== */}
      <aside
        className={`hidden md:flex fixed top-0 left-0 z-30 w-[72px] lg:w-60 flex-col bg-[#030303] border-r border-white/[0.06] ${
          currentTrack ? 'bottom-[72px]' : 'bottom-0'
        }`}
      >
        {/* Logo */}
        <div className="h-16 flex items-center gap-2.5 px-4 lg:px-6 shrink-0">
          <div className="w-8 h-8 rounded-full bg-[#ff0033] flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(255,0,51,0.35)]">
            <Play className="w-3.5 h-3.5 fill-white text-white ml-0.5" />
          </div>
          <span className="hidden lg:block text-lg font-extrabold tracking-tight text-white">
            Super<span className="text-neutral-400 font-semibold"> Music</span>
          </span>
        </div>

        {/* Main Nav */}
        <nav className="px-2 lg:px-3 space-y-0.5 shrink-0">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex flex-col lg:flex-row items-center gap-1 lg:gap-5 px-2 lg:px-4 py-2.5 lg:py-3 rounded-lg transition-colors cursor-pointer ${
                  active ? 'bg-white/[0.1] text-white' : 'text-neutral-300 hover:bg-white/[0.06] hover:text-white'
                }`}
                title={item.label}
              >
                <Icon className={`w-6 h-6 shrink-0 ${active ? 'stroke-[2.4]' : ''}`} />
                <span className={`text-[10px] lg:text-sm ${active ? 'font-bold' : 'font-medium'}`}>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block mx-6 my-4 border-t border-white/[0.08]" />

        {/* New Playlist + Playlist List (desktop large only) */}
        <div className="hidden lg:flex flex-col flex-1 min-h-0 px-3">
          <button
            onClick={() => {
              setActiveTab('library');
              setLibraryFilter('playlists');
              setIsCreatingLibraryPlaylist(true);
            }}
            className="mx-1 mb-3 px-4 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-sm font-semibold text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            新しいプレイリスト
          </button>

          <div className="flex-1 overflow-y-auto no-scrollbar space-y-0.5 pb-3">
            <button
              onClick={() => {
                setActiveTab('library');
                setLibraryFilter('songs');
              }}
              className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.06] text-left transition-colors cursor-pointer"
            >
              <div className="text-sm font-medium text-white truncate">高く評価した曲</div>
              <div className="text-xs text-neutral-400 truncate">自動プレイリスト • {likedTracks.length}曲</div>
            </button>
            {playlists.map((pl) => (
              <button
                key={`side-${pl.id}`}
                onClick={() => handleOpenPlaylistDetail(pl)}
                className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.06] text-left transition-colors cursor-pointer"
              >
                <div className="text-sm font-medium text-white truncate">{pl.title}</div>
                <div className="text-xs text-neutral-400 truncate">
                  {pl.isCurated ? 'Resona' : 'あなた'} • {pl.tracks.length}曲
                </div>
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* ===== MAIN COLUMN ===== */}
      <div className="flex-1 min-w-0 md:ml-[72px] lg:ml-60 flex flex-col">
        {/* Top App Bar */}
        <header className="sticky top-0 z-20 h-14 md:h-16 flex items-center justify-between gap-3 px-4 md:px-6 bg-[#030303]/95 border-b border-white/[0.04]">
          {/* Mobile Logo */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <div className="w-7 h-7 rounded-full bg-[#ff0033] flex items-center justify-center">
              <Play className="w-3 h-3 fill-white text-white ml-0.5" />
            </div>
            <span className="text-base font-extrabold tracking-tight">
              Super<span className="text-neutral-400 font-semibold"> Music</span>
            </span>
          </div>

          {/* Desktop Search Box */}
          <div className="hidden md:block flex-1 max-w-xl relative">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setActiveTab('search');
                handleExecuteSearch();
              }}
              className={`relative flex items-center rounded-lg border transition-colors ${
                isDesktopSearchFocused ? 'bg-[#212121] border-white/25' : 'bg-white/[0.08] border-white/[0.08]'
              }`}
            >
              <Search className="w-5 h-5 text-neutral-400 absolute left-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => {
                  setIsDesktopSearchFocused(true);
                  setShowSuggestions(true);
                }}
                onBlur={() => {
                  setIsDesktopSearchFocused(false);
                  setTimeout(() => setShowSuggestions(false), 150);
                }}
                placeholder="曲、アルバム、アーティストを検索"
                className="w-full bg-transparent pl-11 pr-10 py-2.5 text-sm text-white placeholder-neutral-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchSuggestions([]);
                  }}
                  className="absolute right-2 w-7 h-7 rounded-full hover:bg-white/10 flex items-center justify-center text-neutral-400 hover:text-white cursor-pointer"
                  aria-label="クリア"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </form>
            {isDesktopSearchFocused && renderSuggestionsDropdown()}
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              onClick={() => setActiveTab('search')}
              className="md:hidden w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
              title="検索"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              onClick={handleQuickApkDownload}
              disabled={apkDownloading}
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-xs font-semibold text-white transition-colors cursor-pointer"
              title="Android APKを直接ダウンロード"
            >
              <Download className={`w-4 h-4 ${apkDownloading ? 'animate-bounce' : ''}`} />
              <span>{apkDownloading ? '取得中...' : 'アプリ版 (APK)'}</span>
            </button>
            <button
              onClick={handleQuickApkDownload}
              disabled={apkDownloading}
              className="sm:hidden w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
              title="APKダウンロード"
            >
              <Download className={`w-5 h-5 ${apkDownloading ? 'animate-bounce' : ''}`} />
            </button>
            <button
              onClick={() => setIsMixerOpen(true)}
              className={`relative w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer ${
                (subTrack && isSubPlaying) || (subTrack2 && isSubPlaying2) || isNovelSpeaking
                  ? 'text-amber-300 bg-amber-500/15'
                  : 'text-neutral-200 hover:text-white'
              }`}
              title="同時再生ミキサー（最大3曲 / 曲+朗読）"
            >
              <Layers className="w-5 h-5" />
              {((subTrack && isSubPlaying) || (subTrack2 && isSubPlaying2) || isNovelSpeaking) && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              )}
            </button>
            <button
              onClick={() => setIsPocketModeOpen(true)}
              className="hidden sm:flex w-10 h-10 rounded-full hover:bg-white/10 items-center justify-center text-neutral-200 hover:text-white cursor-pointer"
              title="ポケット消灯再生モード"
            >
              <Moon className="w-5 h-5" />
            </button>
            <button
              onClick={() => setIsEqualizerModalOpen(true)}
              className="hidden sm:flex w-10 h-10 rounded-full hover:bg-white/10 items-center justify-center text-neutral-200 hover:text-white cursor-pointer"
              title="イコライザー"
            >
              <Sliders className="w-5 h-5" />
            </button>
            <button
              onClick={() => setIsWidgetsModalOpen(true)}
              className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-neutral-200 hover:text-white cursor-pointer"
              title="ウィジェット・サムネ表示設定"
            >
              <LayoutGrid className="w-5 h-5" />
            </button>
            <button
              onClick={() => setIsUpdateModalOpen(true)}
              className={`relative w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors active:scale-90 cursor-pointer ${
                hasAvailableUpdate ? 'text-emerald-400 bg-emerald-500/15' : 'text-neutral-200 hover:text-white'
              }`}
              title="アプリ内アップデート確認"
            >
              <RefreshCw className="w-5 h-5" />
              {hasAvailableUpdate && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </button>
            <button
              onClick={() => setIsKotlinModalOpen(true)}
              className="w-8 h-8 ml-1 rounded-full bg-gradient-to-br from-[#ff0033] to-purple-600 flex items-center justify-center text-white text-xs font-bold cursor-pointer"
              title="Androidアプリ詳細"
            >
              <Smartphone className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className={`flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 pt-2 ${currentTrack ? 'pb-40 md:pb-28' : 'pb-24 md:pb-10'}`}>
          {/* ================= HOME ================= */}
          {activeTab === 'home' && (
            <div className="space-y-10">
              {/* Mood Chips Row */}
              <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pt-1">
                {MOOD_CHIPS.map((chip) => {
                  const active = activeMood === chip.id;
                  return (
                    <button
                      key={chip.id}
                      onClick={() => handleQuickMoodPlay(chip.id)}
                      className={`px-4 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        active ? 'bg-white text-black' : 'bg-white/[0.1] text-white hover:bg-white/[0.18]'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              {/* Greeting + Quick Search Hero */}
              <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2a0a12] via-[#140a1f] to-[#0a0f1f] border border-white/[0.06] p-6 sm:p-8">
                <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[#ff0033]/20 blur-3xl pointer-events-none" />
                <div className="absolute right-10 bottom-0 w-48 h-48 rounded-full bg-purple-600/20 blur-3xl pointer-events-none" />
                <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-5">
                  <div className="max-w-xl">
                    <div className="text-sm font-medium text-neutral-300">{greetingText}</div>
                    <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight mt-1 leading-tight">
                      聴きたい曲を、YouTubeからすぐ再生。
                    </h1>
                    <p className="text-sm text-neutral-300 mt-2 leading-relaxed">
                      好きな曲名やアーティスト名で検索して再生したり、マイプレイリストに追加して自分だけのライブラリを作れます。
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2.5 shrink-0">
                    <button
                      onClick={() => setActiveTab('search')}
                      className="px-5 py-2.5 rounded-full bg-white hover:bg-neutral-200 text-black text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Search className="w-4 h-4" />
                      曲を検索する
                    </button>
                    <button
                      onClick={() => setIsImporterOpen(true)}
                      className="px-5 py-2.5 rounded-full bg-white/[0.1] hover:bg-white/[0.18] border border-white/[0.12] text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Youtube className="w-4 h-4" />
                      プレイリスト読込
                    </button>
                  </div>
                </div>
              </section>

              {/* Recently Played (only when user has played songs) */}
              {history.length > 0 && (
                <section>
                  {renderShelfHeader('最近聴いた曲', 'もう一度聴く', {
                    label: 'すべて再生',
                    onClick: () => playTrack(history[0], history),
                  })}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-0.5">
                    {history.slice(0, 8).map((t, i) => renderTrackRow(t, i, history, { showQueueAdd: true }))}
                  </div>
                </section>
              )}

              {/* Quick Picks from User's Library (only when user has searched/saved songs) */}
              {quickPickColumns.length > 0 && (
                <section>
                  {renderShelfHeader('あなたのクイックピック', 'ライブラリからすぐ再生', {
                    label: 'すべて再生',
                    onClick: () => tracks.length > 0 && playTrack(tracks[0], tracks),
                  })}
                  <div className="flex gap-4 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 snap-x snap-mandatory">
                    {quickPickColumns.map((col, colIdx) => (
                      <div key={`qp-col-${colIdx}`} className="w-[86vw] sm:w-[380px] shrink-0 snap-start space-y-0.5">
                        {col.map((t, i) => renderTrackRow(t, colIdx * 4 + i, tracks, { compact: true }))}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* User Playlists (only when user has created or imported playlists) */}
              {playlists.length > 0 && (
                <section>
                  {renderShelfHeader('マイプレイリスト', 'あなたのライブラリ', {
                    label: 'ライブラリを見る',
                    onClick: () => {
                      setActiveTab('library');
                      setLibraryFilter('playlists');
                    },
                  })}
                  <div className="flex gap-4 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
                    {playlists.map((pl) => (
                      <div
                        key={pl.id}
                        onClick={() => handleOpenPlaylistDetail(pl)}
                        className="w-40 sm:w-48 shrink-0 cursor-pointer group"
                      >
                        <div className="relative aspect-square rounded-lg overflow-hidden bg-neutral-900 shadow-lg">
                          {pl.coverImage ? (
                            <img
                              src={pl.coverImage}
                              alt={pl.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-neutral-600">
                              <Music2 className="w-12 h-12" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePlayPlaylist(pl);
                            }}
                            className="absolute bottom-3 right-3 w-11 h-11 rounded-full bg-black/70 backdrop-blur text-white flex items-center justify-center opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 hover:scale-110 transition-all cursor-pointer"
                            title="プレイリストを再生"
                            aria-label="プレイリストを再生"
                          >
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </button>
                        </div>
                        <div className="mt-2.5 text-sm font-semibold text-white line-clamp-2 leading-snug group-hover:underline">
                          {pl.title}
                        </div>
                        <div className="text-xs text-neutral-400 truncate mt-0.5">
                          プレイリスト • {pl.tracks.length}曲
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Empty Library Onboarding State when no songs yet */}
              {tracks.length === 0 && history.length === 0 && playlists.length === 0 && (
                <section className="rounded-2xl bg-[#121212] border border-white/[0.06] p-8 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-white/[0.08] flex items-center justify-center mx-auto text-neutral-300">
                    <Music2 className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-white">まだ再生履歴やライブラリに曲がありません</h3>
                  <p className="text-xs sm:text-sm text-neutral-400 max-w-md mx-auto">
                    検索タブから好きな曲・アーティストを検索して再生すると、ここに履歴やクイックピックが自動的に表示されます。
                  </p>
                  <div className="pt-1">
                    <button
                      onClick={() => setActiveTab('search')}
                      className="px-6 py-2.5 rounded-full bg-white hover:bg-neutral-200 text-black text-sm font-bold transition-colors cursor-pointer"
                    >
                      検索をはじめる
                    </button>
                  </div>
                </section>
              )}

              {/* Android App Promo */}
              <section className="rounded-2xl bg-[#121212] border border-white/[0.06] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#ff0033] flex items-center justify-center shrink-0">
                    <Smartphone className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">Super Music for Android</div>
                    <div className="text-xs text-neutral-400 mt-0.5">
                      画面ロック中のバックグラウンド再生・ウィジェット対応のアプリ版
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleQuickApkDownload}
                    disabled={apkDownloading}
                    className="px-5 py-2 rounded-full bg-white hover:bg-neutral-200 text-black text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    {apkDownloading ? 'ダウンロード中...' : 'APKをダウンロード'}
                  </button>
                  <button
                    onClick={() => setIsKotlinModalOpen(true)}
                    className="px-4 py-2 rounded-full border border-white/20 hover:bg-white/10 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    詳細
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* ================= SEARCH ================= */}
          {activeTab === 'search' && (
            <div className="space-y-7">
              {/* Mobile Search Bar */}
              <div className="md:hidden relative pt-1">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleExecuteSearch();
                  }}
                  className="relative flex items-center rounded-lg bg-white/[0.1] border border-white/[0.08] focus-within:bg-[#212121] focus-within:border-white/25 transition-colors"
                >
                  <Search className="w-5 h-5 text-neutral-400 absolute left-3.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setShowSuggestions(true);
                    }}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                    placeholder="曲、アーティストを検索"
                    className="w-full bg-transparent pl-11 pr-20 py-3 text-sm text-white placeholder-neutral-400 focus:outline-none"
                  />
                  <div className="absolute right-1.5 flex items-center gap-1">
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSearchSuggestions([]);
                        }}
                        className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-neutral-400 cursor-pointer"
                        aria-label="クリア"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={isSearching || !searchQuery.trim()}
                      className="w-8 h-8 rounded-full bg-white text-black disabled:opacity-30 flex items-center justify-center cursor-pointer"
                      aria-label="検索"
                    >
                      {isSearching ? (
                        <span className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <ArrowRight className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </form>
                {renderSuggestionsDropdown()}
              </div>

              {/* Search Result Category Chips */}
              {hasSearched && (
                <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar">
                  {[
                    { id: 'all' as const, label: 'すべて' },
                    { id: 'tracks' as const, label: '曲' },
                    { id: 'live' as const, label: 'ライブ' },
                    { id: 'artists' as const, label: 'アーティスト' },
                  ].map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        setSearchCategory(c.id);
                        if (c.id === 'live' && liveSearchResults.length === 0 && liveArchiveResults.length === 0) {
                          handleFetchLiveResults(searchQuery);
                        }
                      }}
                      className={`px-4 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                        searchCategory === c.id ? 'bg-white text-black' : 'bg-white/[0.1] text-white hover:bg-white/[0.18]'
                      }`}
                    >
                      {c.id === 'live' && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            searchCategory === 'live' ? 'bg-[#ff0033]' : 'bg-[#ff0033] animate-pulse'
                          }`}
                        />
                      )}
                      {c.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Loading */}
              {isSearching && (
                <div className="py-20 flex flex-col items-center justify-center text-center gap-3">
                  <span className="w-8 h-8 border-[3px] border-white/20 border-t-white rounded-full animate-spin" />
                  <div className="text-sm text-neutral-400">「{searchQuery}」を検索しています...</div>
                </div>
              )}

              {/* Results */}
              {!isSearching && hasSearched && (
                <div className="space-y-10">
                  {/* Top Result */}
                  {searchCategory === 'all' && (topArtistResult || youtubeSearchResults[0]) && (
                    <section>
                      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-4">上位の検索結果</h2>
                      {topArtistResult ? (
                        <div
                          onClick={() => handleOpenArtist(topArtistResult.name)}
                          className="group relative overflow-hidden rounded-2xl bg-[#181818] hover:bg-[#212121] border border-white/[0.06] p-5 flex items-center gap-5 cursor-pointer transition-colors max-w-2xl"
                        >
                          <img
                            src={topArtistResult.avatar}
                            alt={topArtistResult.name}
                            className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover shrink-0 shadow-xl"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-2xl sm:text-3xl font-extrabold text-white truncate">{topArtistResult.name}</div>
                            <div className="text-sm text-neutral-400 mt-1">
                              アーティスト • {topArtistResult.monthlyListeners.split(' ')[0]} 人のリスナー
                            </div>
                            <div className="flex gap-2 mt-3">
                              <span className="px-4 py-1.5 rounded-full bg-white text-black text-xs font-bold flex items-center gap-1.5">
                                <Shuffle className="w-3.5 h-3.5" />
                                シャッフル
                              </span>
                              <span className="px-4 py-1.5 rounded-full bg-white/[0.1] text-white text-xs font-semibold">
                                人気順・最新順で見る
                              </span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        youtubeSearchResults[0] && (
                          <div
                            onClick={() => playTrack(youtubeSearchResults[0], youtubeSearchResults)}
                            className="group rounded-2xl bg-[#181818] hover:bg-[#212121] border border-white/[0.06] p-5 flex items-center gap-5 cursor-pointer transition-colors max-w-2xl"
                          >
                            <img
                              src={youtubeSearchResults[0].thumbnail}
                              alt={youtubeSearchResults[0].title}
                              className="w-20 h-20 sm:w-24 sm:h-24 rounded-md object-cover shrink-0 shadow-xl"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-xl sm:text-2xl font-extrabold text-white truncate">{youtubeSearchResults[0].title}</div>
                              <div className="text-sm text-neutral-400 mt-1 truncate">曲 • {youtubeSearchResults[0].artist}</div>
                              <div className="flex gap-2 mt-3">
                                <span className="px-4 py-1.5 rounded-full bg-white text-black text-xs font-bold flex items-center gap-1.5">
                                  <Play className="w-3.5 h-3.5 fill-current" />
                                  再生
                                </span>
                              </div>
                            </div>
                          </div>
                        )
                      )}
                    </section>
                  )}

                  {/* Live Streams & Archives */}
                  {searchCategory === 'live' && (
                    <section className="space-y-6">
                      <div className="flex items-end justify-between gap-3">
                        <h2 className="text-xl sm:text-2xl font-bold tracking-tight flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#ff0033] animate-pulse" />
                          ライブ配信・アーカイブ
                        </h2>
                        <button
                          onClick={() => handleFetchLiveResults(searchQuery)}
                          className="px-3.5 py-1.5 rounded-full border border-white/20 hover:bg-white/10 text-xs font-semibold cursor-pointer"
                        >
                          再取得
                        </button>
                      </div>
                      {isSearchingLive ? (
                        <div className="py-12 flex flex-col items-center justify-center gap-2.5 text-sm text-neutral-400">
                          <span className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                          <span>ライブ配信・アーカイブを検索中...</span>
                        </div>
                      ) : liveSearchResults.length === 0 && liveArchiveResults.length === 0 ? (
                        <div className="py-10 text-center text-sm text-neutral-400">
                          「{searchQuery}」のライブ配信やアーカイブが見つかりませんでした。
                        </div>
                      ) : (
                        <>
                          {liveSearchResults.length > 0 && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2 text-xs font-bold text-neutral-300">
                                <span className="w-2 h-2 rounded-full bg-[#ff0033] animate-pulse" />
                                <span>配信中のライブ ({liveSearchResults.length})</span>
                              </div>
                              <div className="space-y-0.5">
                                {liveSearchResults.map((t, i) =>
                                  renderTrackRow(t, i, liveSearchResults, { showQueueAdd: true })
                                )}
                              </div>
                            </div>
                          )}

                          {liveArchiveResults.length > 0 && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2 text-xs font-bold text-neutral-300">
                                <span className="w-2 h-2 rounded-full bg-neutral-400" />
                                <span>ライブアーカイブ（過去の配信・{liveArchiveResults.length}）</span>
                              </div>
                              <div className="space-y-0.5">
                                {liveArchiveResults.map((t, i) =>
                                  renderTrackRow(t, i, liveArchiveResults, { showQueueAdd: true })
                                )}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </section>
                  )}

                  {/* Songs */}
                  {searchCategory !== 'artists' && searchCategory !== 'live' && (
                    <section>
                      <div className="flex items-end justify-between gap-3 mb-3">
                        <h2 className="text-xl sm:text-2xl font-bold tracking-tight">曲</h2>
                        {youtubeSearchResults.length > 0 && (
                          <button
                            onClick={() => playTrack(youtubeSearchResults[0], youtubeSearchResults)}
                            className="px-4 py-1.5 rounded-full bg-white hover:bg-neutral-200 text-black text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            すべて再生
                          </button>
                        )}
                      </div>
                      {youtubeSearchResults.length > 0 ? (
                        <div className="space-y-0.5">
                          {(searchCategory === 'all' ? youtubeSearchResults.slice(0, 8) : youtubeSearchResults).map((t, i) =>
                            renderTrackRow(t, i, youtubeSearchResults, { showQueueAdd: true })
                          )}
                          {searchCategory === 'all' && youtubeSearchResults.length > 8 && (
                            <button
                              onClick={() => setSearchCategory('tracks')}
                              className="mt-3 px-4 py-1.5 rounded-full border border-white/20 hover:bg-white/10 text-xs font-semibold cursor-pointer"
                            >
                              すべての曲を表示 ({youtubeSearchResults.length})
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="py-10 text-center text-sm text-neutral-400">
                          「{searchQuery}」に一致する曲が見つかりませんでした。別のキーワードでお試しください。
                        </div>
                      )}
                    </section>
                  )}

                  {/* Artists */}
                  {searchCategory !== 'tracks' && searchCategory !== 'live' && matchedArtists.length > 0 && (
                    <section>
                      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-4">アーティスト</h2>
                      <div className="flex sm:grid sm:grid-cols-3 lg:grid-cols-5 gap-5 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
                        {matchedArtists.slice(0, searchCategory === 'all' ? 5 : 30).map((art) => (
                          <div
                            key={art.id}
                            onClick={() => handleOpenArtist(art.name)}
                            className="w-32 sm:w-auto shrink-0 cursor-pointer group text-center"
                          >
                            <div className="aspect-square rounded-full overflow-hidden bg-neutral-900 shadow-lg">
                              <img
                                src={art.avatar}
                                alt={art.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                            </div>
                            <div className="mt-3 text-sm font-semibold text-white truncate group-hover:underline">{art.name}</div>
                            <div className="text-xs text-neutral-400 truncate mt-0.5">アーティスト</div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              )}

              {/* Before Search: Browse */}
              {!hasSearched && !isSearching && (
                <div className="space-y-10">
                  {/* Recent Searches */}
                  {searchHistoryQueries.length > 0 && (
                    <section>
                      <div className="flex items-center justify-between mb-3">
                        <h2 className="text-xl font-bold tracking-tight">最近の検索</h2>
                        <button
                          onClick={clearSearchHistory}
                          className="text-xs font-semibold text-neutral-400 hover:text-white cursor-pointer"
                        >
                          履歴を消去
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {searchHistoryQueries.map((q, i) => (
                          <button
                            key={`hq-${i}`}
                            onClick={() => handleExecuteSearch(q)}
                            className="px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-sm text-white flex items-center gap-2 transition-colors cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5 text-neutral-400" />
                            {q}
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Recently Played From Search */}
                  {searchHistoryTracks.length > 0 && (
                    <section>
                      <h2 className="text-xl font-bold tracking-tight mb-3">最近再生した曲</h2>
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-0.5">
                        {searchHistoryTracks.slice(0, 10).map((t, i) =>
                          renderTrackRow(t, i, searchHistoryTracks, {
                            onRemove: (e) => removeSearchHistoryTrack(t.id, e),
                          })
                        )}
                      </div>
                    </section>
                  )}

                  {/* Browse: Genres & Moods Tiles */}
                  <section>
                    <h2 className="text-xl font-bold tracking-tight mb-4">ジャンルと気分</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                      {[
                        { kw: 'J-POP ヒット', color: 'border-l-[#ff0033]' },
                        { kw: 'アニメ主題歌 神曲', color: 'border-l-amber-400' },
                        { kw: 'ボカロ名曲', color: 'border-l-cyan-400' },
                        { kw: '80s シティポップ', color: 'border-l-fuchsia-400' },
                        { kw: 'Lo-Fi Study Beats', color: 'border-l-emerald-400' },
                        { kw: 'K-POP', color: 'border-l-pink-400' },
                        { kw: 'ロック 邦楽', color: 'border-l-orange-500' },
                        { kw: 'R&B ソウル', color: 'border-l-indigo-400' },
                      ].map((g) => (
                        <button
                          key={g.kw}
                          onClick={() => handleExecuteSearch(g.kw)}
                          className={`h-14 px-4 rounded-lg bg-[#181818] hover:bg-[#262626] border-l-[6px] ${g.color} text-left text-sm font-bold text-white transition-colors cursor-pointer truncate`}
                        >
                          {g.kw}
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* Popular Artists Search */}
                  <section>
                    <h2 className="text-xl font-bold tracking-tight mb-4">人気のアーティスト</h2>
                    <div className="flex flex-wrap gap-2">
                      {['米津玄師', 'YOASOBI', 'Mrs. GREEN APPLE', 'Creepy Nuts', '藤井風', 'Ado', 'Official髭男dism', 'Vaundy', 'King Gnu', 'back number'].map(
                        (kw) => (
                          <button
                            key={kw}
                            onClick={() => handleExecuteSearch(kw)}
                            className="px-4 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-sm font-medium text-white transition-colors cursor-pointer"
                          >
                            {kw}
                          </button>
                        )
                      )}
                    </div>
                  </section>
                </div>
              )}
            </div>
          )}

          {/* ================= FEELINGS ================= */}
          {activeTab === 'feelings' && (
            <div className="space-y-8">
              <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-900/50 via-[#140a1f] to-[#030303] border border-white/[0.06] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
                <div className="absolute -left-10 -top-10 w-56 h-56 rounded-full bg-purple-600/25 blur-3xl pointer-events-none" />
                <div className="relative max-w-xl">
                  <div className="text-xs font-semibold text-purple-300 uppercase tracking-wider">フィーリング・ラジオ</div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">気分で選ぶ、あなただけのミックス</h2>
                  <p className="text-sm text-neutral-300 mt-2 leading-relaxed">
                    最後まで聴いた曲やお気に入りを学習し、気分ごとの相性スコアを自動で最適化します。
                  </p>
                </div>
                <button
                  onClick={() => setIsFeelingModalOpen(true)}
                  className="relative px-5 py-2.5 rounded-full bg-white hover:bg-neutral-200 text-black text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer shrink-0"
                >
                  <Sparkles className="w-4 h-4" />
                  気分診断をはじめる
                </button>
              </section>

              <section>
                {renderShelfHeader('気分とシーン')}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {MOOD_CHIPS.map((mood) => {
                    const rec = recommendTracksByMood(tracks, mood.id);
                    return (
                      <div
                        key={mood.id}
                        onClick={() => handleQuickMoodPlay(mood.id)}
                        className={`group relative aspect-[4/3] rounded-xl overflow-hidden bg-gradient-to-br ${mood.gradient} p-4 flex flex-col justify-between cursor-pointer shadow-lg`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="w-10 h-10 rounded-full bg-black/25 flex items-center justify-center text-white">
                            {mood.icon}
                          </div>
                          <span className="text-[11px] font-semibold text-white/80">{rec.length}曲</span>
                        </div>
                        <div>
                          <div className="text-lg sm:text-xl font-extrabold text-white leading-tight">{mood.label}</div>
                          <div className="text-xs text-white/75 mt-0.5 line-clamp-1">{mood.desc}</div>
                        </div>
                        <div className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-black/70 backdrop-blur text-white flex items-center justify-center opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 transition-all">
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {history.length > 0 && (
                <section>
                  {renderShelfHeader('最近聴いた曲', '再生履歴')}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-0.5">
                    {history.slice(0, 10).map((t, i) => renderTrackRow(t, i, history))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ================= LIBRARY ================= */}
          {activeTab === 'library' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-3 pt-1">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">ライブラリ</h1>
                <button
                  onClick={() => setIsImporterOpen(true)}
                  className="px-4 py-1.5 rounded-full border border-white/20 hover:bg-white/10 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Youtube className="w-4 h-4" />
                  YouTubeから読込
                </button>
              </div>

              {/* Filter Chips */}
              <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar">
                {[
                  { id: 'playlists' as const, label: 'プレイリスト' },
                  { id: 'songs' as const, label: '高く評価した曲' },
                  { id: 'artists' as const, label: 'アーティスト' },
                  { id: 'history' as const, label: '履歴' },
                ].map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setLibraryFilter(c.id)}
                    className={`px-4 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      libraryFilter === c.id ? 'bg-white text-black' : 'bg-white/[0.1] text-white hover:bg-white/[0.18]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              {/* Playlists Grid */}
              {libraryFilter === 'playlists' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
                  {/* New Playlist Tile */}
                  <div className="space-y-2.5">
                    {isCreatingLibraryPlaylist ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const title = newLibraryPlaylistTitle.trim();
                          if (!title) return;
                          handleCreatePlaylistAndAdd(title, currentTrack || undefined);
                          setNewLibraryPlaylistTitle('');
                          setIsCreatingLibraryPlaylist(false);
                        }}
                        className="aspect-square rounded-lg bg-[#181818] border border-white/20 p-4 flex flex-col justify-between animate-fade-in"
                      >
                        <div>
                          <div className="text-xs font-semibold text-neutral-400 mb-2">新しいプレイリスト</div>
                          <input
                            autoFocus
                            type="text"
                            value={newLibraryPlaylistTitle}
                            onChange={(e) => setNewLibraryPlaylistTitle(e.target.value)}
                            placeholder="タイトル"
                            className="w-full bg-transparent border-b border-white/30 focus:border-white py-1.5 text-sm text-white placeholder-neutral-500 focus:outline-none"
                          />
                          <div className="text-[11px] text-neutral-500 mt-2 leading-snug">
                            {currentTrack ? '再生中の曲を最初の1曲として追加します' : '空のプレイリストを作成します'}
                          </div>
                        </div>
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setIsCreatingLibraryPlaylist(false);
                              setNewLibraryPlaylistTitle('');
                            }}
                            className="px-3 py-1 rounded-full hover:bg-white/10 text-xs font-semibold text-neutral-300 cursor-pointer"
                          >
                            取消
                          </button>
                          <button
                            type="submit"
                            disabled={!newLibraryPlaylistTitle.trim()}
                            className="px-3 py-1 rounded-full bg-white text-black disabled:opacity-40 text-xs font-bold cursor-pointer"
                          >
                            作成
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        onClick={() => setIsCreatingLibraryPlaylist(true)}
                        className="w-full aspect-square rounded-lg bg-[#181818] hover:bg-[#232323] border border-dashed border-white/20 flex flex-col items-center justify-center gap-2 text-white transition-colors cursor-pointer"
                      >
                        <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
                          <Plus className="w-6 h-6" />
                        </div>
                        <span className="text-sm font-semibold">新しいプレイリスト</span>
                      </button>
                    )}
                  </div>

                  {/* Liked Songs Auto Playlist */}
                  <div
                    onClick={() => setLibraryFilter('songs')}
                    className="cursor-pointer group space-y-2.5"
                  >
                    <div className="relative aspect-square rounded-lg overflow-hidden bg-gradient-to-br from-[#ff0033] via-rose-700 to-purple-900 flex items-center justify-center shadow-lg">
                      <Heart className="w-14 h-14 text-white fill-white" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white truncate group-hover:underline">高く評価した曲</div>
                      <div className="text-xs text-neutral-400 truncate mt-0.5">自動プレイリスト • {likedTracks.length}曲</div>
                    </div>
                  </div>

                  {playlists.map((pl) => (
                    <div
                      key={`lib-${pl.id}`}
                      onClick={() => handleOpenPlaylistDetail(pl)}
                      className="cursor-pointer group space-y-2.5"
                    >
                      <div className="relative aspect-square rounded-lg overflow-hidden bg-neutral-900 shadow-lg">
                        {pl.coverImage ? (
                          <img
                            src={pl.coverImage}
                            alt={pl.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-neutral-600">
                            <Music2 className="w-12 h-12" />
                          </div>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePlayPlaylist(pl);
                          }}
                          className="absolute bottom-3 right-3 w-11 h-11 rounded-full bg-black/70 backdrop-blur text-white flex items-center justify-center opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 transition-all cursor-pointer"
                          title="全曲再生"
                        >
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </button>
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white truncate group-hover:underline">{pl.title}</div>
                        <div className="text-xs text-neutral-400 truncate mt-0.5">
                          プレイリスト • {pl.isCurated ? 'Resona' : 'あなた'} • {pl.tracks.length}曲
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Liked Songs */}
              {libraryFilter === 'songs' && (
                <section>
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="text-sm text-neutral-400">{likedTracks.length}曲</div>
                    {likedTracks.length > 0 && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            const shuffled = humanRandomShuffle(likedTracks);
                            playTrack(shuffled[0], shuffled);
                          }}
                          className="px-4 py-1.5 rounded-full bg-white hover:bg-neutral-200 text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Shuffle className="w-3.5 h-3.5" />
                          シャッフル
                        </button>
                        <button
                          onClick={() => playTrack(likedTracks[0], likedTracks)}
                          className="px-4 py-1.5 rounded-full bg-white/[0.1] hover:bg-white/[0.18] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          再生
                        </button>
                      </div>
                    )}
                  </div>
                  {likedTracks.length > 0 ? (
                    <div className="space-y-0.5">
                      {likedTracks.map((t, i) => renderTrackRow(t, i, likedTracks, { showIndex: true }))}
                    </div>
                  ) : (
                    <div className="py-16 text-center text-neutral-400 space-y-2">
                      <Heart className="w-10 h-10 mx-auto text-neutral-600" />
                      <p className="text-sm">ハートをタップした曲がここに表示されます</p>
                    </div>
                  )}
                </section>
              )}

              {/* Artists (Followed only — no recommended fallback) */}
              {libraryFilter === 'artists' && (
                <section className="space-y-4">
                  {followedArtists.length > 0 ? (
                    <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-5">
                      {followedArtists.map((art) => (
                        <div
                          key={`libart-${art.id}`}
                          onClick={() => handleOpenFollowedArtist(art)}
                          className="cursor-pointer group text-center"
                        >
                          <div className="aspect-square rounded-full overflow-hidden bg-neutral-900 shadow-lg">
                            <img
                              src={art.avatar}
                              alt={art.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              loading="lazy"
                            />
                          </div>
                          <div className="mt-2.5 text-sm font-semibold text-white truncate group-hover:underline">{art.name}</div>
                          <div className="text-xs text-neutral-400 truncate">フォロー中</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-16 text-center text-neutral-400 space-y-2">
                      <Users className="w-10 h-10 mx-auto text-neutral-600" />
                      <p className="text-sm">フォロー中のアーティストはまだいません</p>
                      <p className="text-xs text-neutral-500">
                        アーティストページの「フォロー」を押すとここに追加されます
                      </p>
                    </div>
                  )}
                </section>
              )}

              {/* History */}
              {libraryFilter === 'history' && (
                <section>
                  {history.length > 0 ? (
                    <div className="space-y-0.5">
                      {history.map((t, i) => renderTrackRow(t, i, history))}
                    </div>
                  ) : (
                    <div className="py-16 text-center text-neutral-400 text-sm">再生履歴はまだありません</div>
                  )}
                </section>
              )}
            </div>
          )}

          {/* ================= AUDIOBOOK (小説家になろう / カクヨム朗読) ================= */}
          {activeTab === 'audiobook' && (
            <AudiobookPanel
              bookshelf={bookshelf}
              onSaveBook={handleSaveBook}
              onRemoveBook={handleRemoveBook}
              activeWork={activeNovel}
              activeChapter={activeChapter}
              activeParagraphIdx={activeParagraphIdx}
              isSpeaking={isNovelSpeaking}
              rate={novelRate}
              pitch={novelPitch}
              novelVolume={novelVolume}
              isNovelMuted={isNovelMuted}
              voiceURI={novelVoiceURI}
              autoNextEpisode={autoNextEpisode}
              sleepTimerMode={sleepTimerMode}
              isPlayerOpen={isAudiobookPlayerOpen}
              onOpenPlayer={() => setIsAudiobookPlayerOpen(true)}
              onClosePlayer={() => setIsAudiobookPlayerOpen(false)}
              onStartChapter={handleStartNovelChapter}
              onToggleSpeak={() => setIsNovelSpeaking((prev) => !prev)}
              onJumpParagraph={(idx) => setActiveParagraphIdx(idx)}
              onRateChange={setNovelRate}
              onPitchChange={setNovelPitch}
              onNovelVolumeChange={(v) => {
                setNovelVolume(v);
                if (v > 0 && isNovelMuted) setIsNovelMuted(false);
              }}
              onToggleNovelMute={() => setIsNovelMuted((prev) => !prev)}
              onVoiceURIChange={setNovelVoiceURI}
              onAutoNextChange={setAutoNextEpisode}
              onSleepTimerChange={setSleepTimerMode}
              onLoadWorkPage={handleLoadWorkPage}
              mainTrack={currentTrack}
              isMainPlaying={isPlaying}
              mainVolume={volume}
              onToggleMainPlay={() => setIsPlaying((prev) => !prev)}
              onMainVolumeChange={(v) => setVolume(v)}
              onOpenMixer={() => setIsMixerOpen(true)}
            />
          )}
        </main>
      </div>

      {/* ===== Bottom Player Bar ===== */}
      <BottomPlayerBar
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        onTogglePlay={(e) => {
          e.stopPropagation();
          setIsPlaying((prev) => !prev);
        }}
        onNext={(e) => {
          e.stopPropagation();
          handleNext();
        }}
        onPrevious={(e) => {
          e.stopPropagation();
          handlePrevious();
        }}
        onSeek={handleSeek}
        onClickBar={() => setIsPlayerModalOpen(true)}
        onOpenArtist={handleOpenArtist}
        onOpenAddToPlaylist={handleOpenAddToPlaylist}
        isLiked={isTrackLiked(currentTrack)}
        onToggleLike={(e) => {
          e.stopPropagation();
          handleToggleLike();
        }}
        volume={volume}
        isMuted={isMuted}
        onVolumeChange={(v) => setVolume(v)}
        onToggleMute={(e) => {
          e.stopPropagation();
          setIsMuted((prev) => !prev);
        }}
        shuffleMode={shuffleMode}
        repeatMode={repeatMode}
        onToggleShuffle={(e) => {
          e.stopPropagation();
          handleToggleShuffle();
        }}
        onToggleRepeat={(e) => {
          e.stopPropagation();
          handleToggleRepeat();
        }}
      />

      {/* ===== Mobile Bottom Navigation (YouTube Music) ===== */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#0f0f0f] border-t border-white/[0.08] grid grid-cols-5 select-none">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={`mnav-${item.id}`}
              onClick={() => setActiveTab(item.id)}
              className="flex flex-col items-center justify-center gap-1 cursor-pointer"
              aria-label={item.label}
            >
              <span
                className={`w-12 h-7 rounded-full flex items-center justify-center transition-colors ${
                  active ? 'bg-white/[0.14] text-white' : 'text-neutral-400'
                }`}
              >
                <Icon className={`w-[21px] h-[21px] ${active ? 'stroke-[2.4]' : ''}`} />
              </span>
              <span className={`text-[10px] ${active ? 'text-white font-bold' : 'text-neutral-400 font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Background-resilient Unified Audio Stream Engines (Deck A + Deck B + Deck C)
          Size 240x135 + opacity 0.01 ensures YouTube Live HLS decodes audio cleanly on Android WebView
          while pointer-events-none prevents intercepting any taps */}
      <div
        className="fixed bottom-0 right-0 w-[240px] h-[135px] opacity-[0.01] overflow-hidden pointer-events-none z-0"
        title="Background Audio Engine"
        aria-hidden="true"
      >
        {currentTrack && (
          <UnifiedAudioEngine
            ref={playerRef}
            instanceId="main"
            youtubeId={currentTrack.youtubeId}
            isLive={Boolean(currentTrack.isLive)}
            isLiveArchive={Boolean(currentTrack.isLiveArchive || (currentTrack.duration || 0) >= 1800)}
            isPlaying={isPlaying}
            volume={volume}
            isMuted={isMuted}
            repeatMode={repeatMode}
            onTimeUpdate={(cur, dur) => {
              if (
                pendingMainSeekRef.current &&
                pendingMainSeekRef.current.youtubeId === currentTrack.youtubeId &&
                pendingMainSeekRef.current.seconds > 2
              ) {
                const targetSec = pendingMainSeekRef.current.seconds;
                pendingMainSeekRef.current = null;
                playerRef.current?.seekTo(targetSec);
                currentTimeRef.current = targetSec;
                playbackClock.updateMain(targetSec, dur || currentTrack.duration || 0);
                return;
              }
              currentTimeRef.current = cur;
              playbackClock.updateMain(cur, dur || currentTrack.duration || 0);
              if (dur > 0 && Math.abs(dur - duration) >= 1) {
                setDuration(dur);
              }
              const now = Date.now();
              if (now - lastMediaSessionPosSyncRef.current >= 2000) {
                lastMediaSessionPosSyncRef.current = now;
                updateMediaSessionPosition(cur, dur || currentTrack.duration || 0);
              }
            }}
            onTrackEnded={handleTrackEnded}
            onEngineChange={(mode) => setAudioEngineMode(mode)}
            onError={() => {
              if (currentTrack.isLive) {
                setIsPlaying(false);
                showPlaylistToast('このライブ配信は埋め込み制限または配信終了のため再生できませんでした');
                return;
              }
              handleNext();
            }}
          />
        )}
        {subTrack && (
          <UnifiedAudioEngine
            ref={subPlayerRef}
            instanceId="sub"
            youtubeId={subTrack.youtubeId}
            isLive={Boolean(subTrack.isLive)}
            isLiveArchive={Boolean(subTrack.isLiveArchive || (subTrack.duration || 0) >= 1800)}
            isPlaying={isSubPlaying}
            volume={subVolume}
            isMuted={isSubMuted}
            repeatMode="one"
            onTimeUpdate={(cur, dur) => {
              if (
                pendingSubSeekRef.current &&
                pendingSubSeekRef.current.youtubeId === subTrack.youtubeId &&
                pendingSubSeekRef.current.seconds > 2
              ) {
                const targetSec = pendingSubSeekRef.current.seconds;
                pendingSubSeekRef.current = null;
                subPlayerRef.current?.seekTo(targetSec);
                playbackClock.updateSub(targetSec, dur || subTrack.duration || 0);
                return;
              }
              playbackClock.updateSub(cur, dur || subTrack.duration || 0);
            }}
            onTrackEnded={() => {
              subPlayerRef.current?.seekTo(0);
              subPlayerRef.current?.replay();
            }}
            onError={() => {
              setIsSubPlaying(false);
            }}
          />
        )}
        {subTrack2 && (
          <UnifiedAudioEngine
            ref={subPlayer2Ref}
            instanceId="sub2"
            youtubeId={subTrack2.youtubeId}
            isLive={Boolean(subTrack2.isLive)}
            isLiveArchive={Boolean(subTrack2.isLiveArchive || (subTrack2.duration || 0) >= 1800)}
            isPlaying={isSubPlaying2}
            volume={subVolume2}
            isMuted={isSubMuted2}
            repeatMode="one"
            onTimeUpdate={(cur, dur) => {
              if (
                pendingSub2SeekRef.current &&
                pendingSub2SeekRef.current.youtubeId === subTrack2.youtubeId &&
                pendingSub2SeekRef.current.seconds > 2
              ) {
                const targetSec = pendingSub2SeekRef.current.seconds;
                pendingSub2SeekRef.current = null;
                subPlayer2Ref.current?.seekTo(targetSec);
                playbackClock.updateSub2(targetSec, dur || subTrack2.duration || 0);
                return;
              }
              playbackClock.updateSub2(cur, dur || subTrack2.duration || 0);
            }}
            onTrackEnded={() => {
              subPlayer2Ref.current?.seekTo(0);
              subPlayer2Ref.current?.replay();
            }}
            onError={() => {
              setIsSubPlaying2(false);
            }}
          />
        )}
      </div>

      {/* ===== Modals (Mounted only when open for 60fps mobile performance) ===== */}
      {isPlayerModalOpen && (
        <MaterialPlayerModal
          isOpen={isPlayerModalOpen}
          onClose={() => setIsPlayerModalOpen(false)}
          currentTrack={currentTrack}
          isPlaying={isPlaying}
          volume={volume}
          isMuted={isMuted}
          shuffleMode={shuffleMode}
          repeatMode={repeatMode}
          queue={queue}
          currentQueueIndex={currentQueueIndex}
          isLiked={isTrackLiked(currentTrack)}
          onTogglePlay={() => setIsPlaying((prev) => !prev)}
          onNext={handleNext}
          onPrevious={handlePrevious}
          onSeek={handleSeek}
          onVolumeChange={(val) => setVolume(val)}
          onToggleMute={() => setIsMuted((prev) => !prev)}
          onToggleShuffle={handleToggleShuffle}
          onToggleRepeat={handleToggleRepeat}
          onToggleLike={handleToggleLike}
          onOpenEqualizer={() => setIsEqualizerModalOpen(true)}
          onOpenPocketMode={() => setIsPocketModeOpen(true)}
          onOpenArtist={handleOpenArtist}
          onOpenAddToPlaylist={handleOpenAddToPlaylist}
          audioEngineMode={audioEngineMode}
          onSelectQueueTrack={(idx) => {
            setCurrentQueueIndex(idx);
            setCurrentTrack(queue[idx]);
            currentTimeRef.current = 0;
            playbackClock.resetMain(queue[idx].duration);
            setDuration(queue[idx].duration);
            setIsPlaying(true);
          }}
        />
      )}

      {isEqualizerModalOpen && (
        <AudioEqualizerModal
          isOpen={isEqualizerModalOpen}
          onClose={() => setIsEqualizerModalOpen(false)}
          bands={eqBands}
          onBandsChange={setEqBands}
          bassBoost={bassBoost}
          onBassBoostChange={setBassBoost}
          spatialAudio={spatialAudio}
          onSpatialAudioChange={setSpatialAudio}
          hiResMode={hiResMode}
          onHiResModeChange={setHiResMode}
        />
      )}

      {isFeelingModalOpen && (
        <FeelingRecommendModal
          isOpen={isFeelingModalOpen}
          onClose={() => setIsFeelingModalOpen(false)}
          tracks={tracks}
          onPlayRecommendedQueue={(recTracks, mood) => {
            if (recTracks.length > 0) {
              playTrack(recTracks[0], recTracks, mood);
            }
          }}
          onSelectTrack={(track, mood) => {
            playTrack(track, undefined, mood);
          }}
          onOpenAddToPlaylist={handleOpenAddToPlaylist}
        />
      )}

      {isWidgetsModalOpen && (
        <AndroidWidgetsModal
          isOpen={isWidgetsModalOpen}
          onClose={() => setIsWidgetsModalOpen(false)}
          currentTrack={currentTrack}
          isPlaying={isPlaying}
          onTogglePlay={() => setIsPlaying((prev) => !prev)}
          onNext={handleNext}
          onPrevious={handlePrevious}
          onQuickMoodPlay={handleQuickMoodPlay}
          onSelectTrack={(track) => playTrack(track)}
          recentTracks={history}
          hideWidgetThumbnail={hideWidgetThumbnail}
          onToggleHideWidgetThumbnail={() => setHideWidgetThumbnail((prev) => !prev)}
        />
      )}

      {isMixerOpen && (
        <DualMixerModal
          isOpen={isMixerOpen}
          onClose={() => setIsMixerOpen(false)}
          mainTrack={currentTrack}
          isMainPlaying={isPlaying}
          mainVolume={volume}
          isMainMuted={isMuted}
          onToggleMainPlay={() => setIsPlaying((prev) => !prev)}
          onMainVolumeChange={(v) => setVolume(v)}
          onToggleMainMute={() => setIsMuted((prev) => !prev)}
          subTrack={subTrack}
          isSubPlaying={isSubPlaying}
          subVolume={subVolume}
          isSubMuted={isSubMuted}
          onSelectSubTrack={handleSelectSubTrack}
          onClearSubTrack={handleClearSubTrack}
          onSwapMainAndSub={handleSwapMainAndSub}
          onToggleSubPlay={() => setIsSubPlaying((prev) => !prev)}
          onSubVolumeChange={(v) => setSubVolume(v)}
          onToggleSubMute={() => setIsSubMuted((prev) => !prev)}
          subTrack2={subTrack2}
          isSubPlaying2={isSubPlaying2}
          subVolume2={subVolume2}
          isSubMuted2={isSubMuted2}
          onSelectSubTrack2={handleSelectSubTrack2}
          onClearSubTrack2={handleClearSubTrack2}
          onSwapMainAndSub2={handleSwapMainAndSub2}
          onToggleSubPlay2={() => setIsSubPlaying2((prev) => !prev)}
          onSubVolumeChange2={(v) => setSubVolume2(v)}
          onToggleSubMute2={() => setIsSubMuted2((prev) => !prev)}
          activeNovel={activeNovel}
          activeChapter={activeChapter}
          isNovelSpeaking={isNovelSpeaking}
          novelRate={novelRate}
          novelVolume={novelVolume}
          isNovelMuted={isNovelMuted}
          onToggleNovelSpeak={() => setIsNovelSpeaking((prev) => !prev)}
          onNovelRateChange={setNovelRate}
          onNovelVolumeChange={(v) => {
            setNovelVolume(v);
            if (v > 0 && isNovelMuted) setIsNovelMuted(false);
          }}
          onToggleNovelMute={() => setIsNovelMuted((prev) => !prev)}
          onOpenNovelTab={() => {
            setIsMixerOpen(false);
            setActiveTab('audiobook');
          }}
          availableTracks={[...history, ...tracks]}
        />
      )}

      {isImporterOpen && (
        <YouTubePlaylistImporter
          isOpen={isImporterOpen}
          onClose={() => setIsImporterOpen(false)}
          onImportPlaylist={handleImportPlaylist}
          onImportSingleTrack={handleImportSingleTrack}
        />
      )}

      {isKotlinModalOpen && (
        <KotlinArchitectureModal
          isOpen={isKotlinModalOpen}
          onClose={() => setIsKotlinModalOpen(false)}
        />
      )}

      {isUpdatePromptOpen && autoUpdateResult && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
          onClick={() => setIsUpdatePromptOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#181818] border border-white/[0.12] shadow-2xl p-5 text-white space-y-4 animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#ff0033] to-rose-600 flex items-center justify-center shrink-0">
                <RefreshCw className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-white leading-snug">
                  アプリの更新があります
                </h3>
                <p className="text-xs text-emerald-300 font-semibold mt-0.5">
                  v{getInstalledAppVersion().versionName} → v{autoUpdateResult.latestVersionName}
                </p>
              </div>
            </div>

            <p className="text-xs text-neutral-300 leading-relaxed">
              新しいバージョンの Super Music が公開されています。今すぐ更新しますか？
            </p>

            {autoUpdateResult.releaseNotes && (
              <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06] text-xs text-neutral-200 whitespace-pre-wrap max-h-28 overflow-y-auto leading-relaxed">
                {autoUpdateResult.releaseNotes}
              </div>
            )}

            <div className="flex items-center gap-2.5 pt-1">
              <button
                onClick={() => setIsUpdatePromptOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-neutral-200 text-sm font-semibold transition-colors cursor-pointer"
              >
                あとで
              </button>
              <button
                onClick={() => {
                  setIsUpdatePromptOpen(false);
                  setAutoStartUpdateInstall(true);
                  setIsUpdateModalOpen(true);
                }}
                className="flex-1 py-2.5 rounded-xl bg-white hover:bg-neutral-200 text-black text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                更新する
              </button>
            </div>
          </div>
        </div>
      )}

      {isUpdateModalOpen && (
        <AppUpdateModal
          isOpen={isUpdateModalOpen}
          onClose={() => {
            setIsUpdateModalOpen(false);
            setAutoStartUpdateInstall(false);
          }}
          initialResult={autoUpdateResult}
          autoStartInstall={autoStartUpdateInstall}
          onUpdateFoundChange={setHasAvailableUpdate}
        />
      )}

      {isPocketModeOpen && (
        <PocketModeModal
          isOpen={isPocketModeOpen}
          onClose={() => setIsPocketModeOpen(false)}
          currentTrack={currentTrack}
          isPlaying={isPlaying}
          volume={volume}
          isMuted={isMuted}
          onTogglePlay={() => setIsPlaying((prev) => !prev)}
          onNext={handleNext}
          onPrevious={handlePrevious}
          onToggleMute={() => setIsMuted((prev) => !prev)}
        />
      )}

      {isArtistModalOpen && (
        <ArtistDetailModal
          isOpen={isArtistModalOpen}
          onClose={() => setIsArtistModalOpen(false)}
          artist={selectedArtist}
          currentTrack={currentTrack}
          isPlaying={isPlaying}
          onPlayTrack={playTrack}
          onTogglePlay={() => setIsPlaying((prev) => !prev)}
          likedTrackIds={likedTrackIds}
          onToggleLikeTrack={toggleLikeTrackId}
          onOpenAddToPlaylist={handleOpenAddToPlaylist}
          isFollowing={selectedArtist ? isArtistFollowed(selectedArtist.id) : false}
          onToggleFollow={handleToggleFollowArtist}
        />
      )}

      {isAddToPlaylistModalOpen && (
        <AddToPlaylistModal
          isOpen={isAddToPlaylistModalOpen}
          onClose={() => setIsAddToPlaylistModalOpen(false)}
          track={trackToAddToPlaylist}
          playlists={playlists}
          onCreatePlaylistAndAdd={handleCreatePlaylistAndAdd}
          onToggleTrackInPlaylist={handleToggleTrackInPlaylist}
        />
      )}

      {isPlaylistDetailModalOpen && (
        <PlaylistDetailModal
          isOpen={isPlaylistDetailModalOpen}
          onClose={() => setIsPlaylistDetailModalOpen(false)}
          playlist={selectedPlaylistForDetail}
          currentTrack={currentTrack}
          isPlaying={isPlaying}
          onPlayTrack={playTrack}
          onPlayAll={handlePlayAllInPlaylist}
          onShufflePlay={handleShufflePlayPlaylist}
          onRemoveTrackFromPlaylist={handleRemoveTrackFromPlaylist}
          onDeletePlaylist={handleDeletePlaylist}
          onOpenArtist={handleOpenArtist}
          likedTrackIds={likedTrackIds}
          onToggleLikeTrack={toggleLikeTrackId}
          onOpenAddToPlaylist={handleOpenAddToPlaylist}
        />
      )}

      {/* Snackbar Toast (YouTube Music style, bottom-left) */}
      {playlistToast && (
        <div
          className={`fixed left-4 right-4 sm:right-auto sm:left-6 z-[100] px-4 py-3 rounded-lg bg-[#f1f1f1] text-black text-sm font-medium shadow-2xl flex items-center gap-2.5 animate-slide-up pointer-events-none sm:max-w-sm ${
            currentTrack ? 'bottom-[136px] md:bottom-[88px]' : 'bottom-20 md:bottom-6'
          }`}
        >
          <Check className="w-4 h-4 shrink-0" />
          <span className="truncate">{playlistToast}</span>
        </div>
      )}
    </div>
  );
}
