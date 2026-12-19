import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  RotateCw,
  Search,
  Link2,
  Bookmark,
  BookmarkCheck,
  Clock,
  ChevronRight,
  ChevronDown,
  List,
  FileText,
  Volume2,
  VolumeX,
  Layers,
  Headphones,
  RefreshCw,
  Download,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { NovelWork, NovelChapterContent } from '../types/novel';
import { Track } from '../types/music';
import { searchNovels, fetchNovelWork, fetchNovelChapter } from '../utils/novelApi';
import {
  getCachedUrlsForWork,
  clearCachedChaptersForWork,
  prefetchNovelChapters,
} from '../utils/novelOfflineCache';
import { novelTts, TtsVoiceOption } from '../utils/novelTts';
import { AnimatedPlayPauseIcon } from './AnimatedPlayPauseIcon';

interface AudiobookPanelProps {
  bookshelf: NovelWork[];
  onSaveBook: (work: NovelWork) => void;
  onRemoveBook: (workId: string) => void;
  // Shared live narration state lifted in App so narration persists across tabs & simultaneous playback
  activeWork: NovelWork | null;
  activeChapter: NovelChapterContent | null;
  activeParagraphIdx: number;
  isSpeaking: boolean;
  rate: number;
  pitch: number;
  novelVolume: number;
  isNovelMuted: boolean;
  voiceURI: string;
  autoNextEpisode: boolean;
  sleepTimerMode: 'off' | '5' | '15' | '30' | 'chapter';
  isPlayerOpen: boolean;
  onOpenPlayer: () => void;
  onClosePlayer: () => void;
  onStartChapter: (work: NovelWork, chapterIdx: number, startParagraphIdx?: number, autoPlay?: boolean) => void;
  onToggleSpeak: () => void;
  onJumpParagraph: (idx: number) => void;
  onRateChange: (rate: number) => void;
  onPitchChange: (pitch: number) => void;
  onNovelVolumeChange: (v: number) => void;
  onToggleNovelMute: () => void;
  onVoiceURIChange: (uri: string) => void;
  onAutoNextChange: (enabled: boolean) => void;
  onSleepTimerChange: (mode: 'off' | '5' | '15' | '30' | 'chapter') => void;
  onLoadWorkPage: (work: NovelWork, page: number) => void;
  // Simultaneous BGM playback control
  mainTrack: Track | null;
  isMainPlaying: boolean;
  mainVolume: number;
  onToggleMainPlay: () => void;
  onMainVolumeChange: (v: number) => void;
  onOpenMixer: () => void;
}

export const AudiobookPanel: React.FC<AudiobookPanelProps> = ({
  bookshelf,
  onSaveBook,
  onRemoveBook,
  activeWork,
  activeChapter,
  activeParagraphIdx,
  isSpeaking,
  rate,
  pitch,
  novelVolume,
  isNovelMuted,
  voiceURI,
  autoNextEpisode,
  sleepTimerMode,
  isPlayerOpen,
  onOpenPlayer,
  onClosePlayer,
  onStartChapter,
  onToggleSpeak,
  onJumpParagraph,
  onRateChange,
  onPitchChange,
  onNovelVolumeChange,
  onToggleNovelMute,
  onVoiceURIChange,
  onAutoNextChange,
  onSleepTimerChange,
  onLoadWorkPage,
  mainTrack,
  isMainPlaying,
  mainVolume,
  onToggleMainPlay,
  onMainVolumeChange,
  onOpenMixer,
}) => {
  const [sourceFilter, setSourceFilter] = useState<'all' | 'narou' | 'kakuyomu' | 'alphapolis' | 'estar'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [searchResults, setSearchResults] = useState<NovelWork[]>([]);
  const [isLoadingSearch, setIsLoadingSearch] = useState(false);
  const [isLoadingUrl, setIsLoadingUrl] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inspectWork, setInspectWork] = useState<NovelWork | null>(null);
  const [playerSubTab, setPlayerSubTab] = useState<'reader' | 'chapters'>('reader');
  const [voices, setVoices] = useState<TtsVoiceOption[]>([]);
  const [cachedUrls, setCachedUrls] = useState<Set<string>>(new Set());
  const [prefetchState, setPrefetchState] = useState<{ active: boolean; done: number; total: number }>({
    active: false,
    done: 0,
    total: 0,
  });
  const prefetchAbortRef = useRef<AbortController | null>(null);
  const activeParagraphRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const loadVoices = () => {
      setVoices(novelTts.getJapaneseVoices());
    };
    loadVoices();
    const retryTimer = setTimeout(loadVoices, 800);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    return () => clearTimeout(retryTimer);
  }, [isPlayerOpen]);

  // Refresh offline cached chapter indicator for whichever work is currently inspected or active
  const watchedWorkId = inspectWork?.id || activeWork?.id || '';
  const refreshCachedUrls = async (workId: string) => {
    if (!workId) {
      setCachedUrls(new Set());
      return;
    }
    const urls = await getCachedUrlsForWork(workId);
    setCachedUrls(urls);
  };

  useEffect(() => {
    refreshCachedUrls(watchedWorkId);
  }, [watchedWorkId, activeChapter?.url]);

  const handlePrefetchNext = async (work: NovelWork, startIdx: number, count = 10) => {
    if (prefetchState.active) return;
    prefetchAbortRef.current?.abort();
    const controller = new AbortController();
    prefetchAbortRef.current = controller;
    setPrefetchState({ active: true, done: 0, total: count });
    try {
      await prefetchNovelChapters(
        work,
        startIdx,
        count,
        fetchNovelChapter,
        (done, total) => setPrefetchState({ active: true, done, total }),
        controller.signal
      );
      await refreshCachedUrls(work.id);
    } finally {
      setPrefetchState({ active: false, done: 0, total: 0 });
    }
  };

  const handleClearOfflineCache = async (workId: string) => {
    await clearCachedChaptersForWork(workId);
    await refreshCachedUrls(workId);
  };

  // Scroll active paragraph smoothly inside reader
  useEffect(() => {
    if (isPlayerOpen && playerSubTab === 'reader' && activeParagraphRef.current) {
      activeParagraphRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeParagraphIdx, isPlayerOpen, playerSubTab]);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsLoadingSearch(true);
    setErrorMsg(null);
    try {
      const res = await searchNovels(searchQuery, sourceFilter);
      setSearchResults(res);
      if (res.length === 0) {
        setErrorMsg('該当する作品が見つかりませんでした。別のキーワードやURLでお試しください。');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || '小説の検索に失敗しました');
    } finally {
      setIsLoadingSearch(false);
    }
  };

  const handleImportUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed || isLoadingUrl) return;
    setIsLoadingUrl(true);
    setErrorMsg(null);
    try {
      const work = await fetchNovelWork(trimmed, 1);
      // If pasted URL was directly a chapter URL, start reading that chapter right away
      const isNarouEp = /ncode\.syosetu\.com\/n[a-z0-9]+\/(\d+)/i.exec(trimmed);
      const isKakuEp = /kakuyomu\.jp\/works\/\d+\/episodes\/(\d+)/i.exec(trimmed);
      const isAlphaEp = /alphapolis\.co\.jp\/novel\/\d+\/\d+\/episode\/(\d+)/i.exec(trimmed);
      const isEstarViewer = /estar\.jp\/novels\/\d+\/viewer/i.exec(trimmed);
      if (isNarouEp) {
        const idx = Math.max(0, Number(isNarouEp[1]) - 1);
        onSaveBook(work);
        onStartChapter(work, idx, 0, true);
        onOpenPlayer();
      } else if (isKakuEp) {
        const epIdx = work.chapters.findIndex((c) => c.url.includes(isKakuEp[1]));
        onSaveBook(work);
        onStartChapter(work, epIdx >= 0 ? epIdx : 0, 0, true);
        onOpenPlayer();
      } else if (isAlphaEp) {
        const epIdx = work.chapters.findIndex((c) => c.url.includes(`/episode/${isAlphaEp[1]}`));
        onSaveBook(work);
        onStartChapter(work, epIdx >= 0 ? epIdx : 0, 0, true);
        onOpenPlayer();
      } else if (isEstarViewer) {
        const pageM = /[?&]page=(\d+)/.exec(trimmed);
        const epIdx = pageM
          ? work.chapters.findIndex((c) => c.url.includes(`page=${pageM[1]}`))
          : 0;
        onSaveBook(work);
        onStartChapter(work, epIdx >= 0 ? epIdx : 0, 0, true);
        onOpenPlayer();
      } else {
        setInspectWork(work);
      }
      setUrlInput('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'URLの読み込みに失敗しました');
    } finally {
      setIsLoadingUrl(false);
    }
  };

  const handleOpenWork = async (work: NovelWork) => {
    setErrorMsg(null);
    const saved = bookshelf.find((b) => b.id === work.id);
    const mergedProgress = {
      lastReadChapterIdx: work.lastReadChapterIdx ?? saved?.lastReadChapterIdx,
      lastReadParagraphIdx: work.lastReadParagraphIdx ?? saved?.lastReadParagraphIdx,
    };
    if (work.chapters && work.chapters.length > 0) {
      setInspectWork({ ...work, ...mergedProgress });
      return;
    }
    setIsLoadingUrl(true);
    try {
      const targetPage = Math.floor((mergedProgress.lastReadChapterIdx ?? 0) / 100) + 1;
      const loaded = await fetchNovelWork(work.url, targetPage);
      setInspectWork({
        ...loaded,
        ...mergedProgress,
      });
    } catch (err: any) {
      setErrorMsg(err?.message || '目次データの取得に失敗しました');
    } finally {
      setIsLoadingUrl(false);
    }
  };

  const isInBookshelf = (workId: string) => bookshelf.some((b) => b.id === workId);

  const sourceLabel = (s: string) =>
    s === 'narou'
      ? '小説家になろう'
      : s === 'kakuyomu'
        ? 'カクヨム'
        : s === 'alphapolis'
          ? 'アルファポリス'
          : s === 'estar'
            ? 'エブリスタ'
            : 'テキスト';

  return (
    <div className="space-y-8">
      {/* Amazon Music Audiobook Style Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2a190a] via-[#1c0f13] to-[#0b0f1d] border border-white/[0.08] p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold mb-2">
              <Headphones className="w-3.5 h-3.5" />
              オーディオブック・朗読
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
              小説家になろう・カクヨムを、<br />
              耳で聴く。音楽との同時再生も自在に。
            </h1>
            <p className="text-xs sm:text-sm text-neutral-300 mt-2 leading-relaxed">
              Amazon Musicのオーディオブックのように再生速度調整・スリープタイマー・続きから再生に対応。曲や環境音をBGMとして流しながら同時に朗読を聴けます。
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            {activeWork && (
              <button
                onClick={onOpenPlayer}
                className="px-5 py-2.5 rounded-full bg-white hover:bg-neutral-200 text-black text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <AnimatedPlayPauseIcon isPlaying={isSpeaking} className="w-4 h-4" />
                朗読プレイヤーを開く
              </button>
            )}
            <button
              onClick={onOpenMixer}
              className="px-4 py-2.5 rounded-full bg-white/[0.1] hover:bg-white/[0.18] border border-white/[0.12] text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Layers className="w-4 h-4" />
              曲×朗読 同時再生設定
            </button>
          </div>
        </div>
      </section>

      {/* Active Audiobook Mini Resume Strip */}
      {activeWork && activeChapter && (
        <div
          onClick={onOpenPlayer}
          className="p-4 rounded-xl bg-[#181818] hover:bg-[#222222] border border-white/[0.08] flex items-center justify-between gap-3 cursor-pointer transition-colors"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className={`w-12 h-14 rounded-md bg-gradient-to-br ${activeWork.coverGradient} p-1.5 flex flex-col justify-end shrink-0 border border-white/10`}>
              <span className="text-[7px] font-bold text-white/80 line-clamp-2 leading-tight">{activeWork.title}</span>
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-amber-300">
                {isSpeaking ? '朗読再生中' : '朗読一時停止中'} • {rate.toFixed(1)}x
              </div>
              <div className="text-sm font-bold text-white truncate">{activeWork.title}</div>
              <div className="text-xs text-neutral-400 truncate">
                {activeChapter.title} ({activeParagraphIdx + 1}/{Math.max(1, activeChapter.paragraphs.length)}段落)
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={onToggleSpeak}
              className="w-10 h-10 rounded-full bg-white text-black hover:bg-neutral-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              <AnimatedPlayPauseIcon isPlaying={isSpeaking} className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Search & URL Import Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Search Novels */}
        <div className="p-4 rounded-xl bg-[#121212] border border-white/[0.08] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-neutral-200 flex items-center gap-1.5">
              <Search className="w-4 h-4 text-amber-400" />
              作品を検索
            </span>
            <div className="flex gap-1">
              {[
                { id: 'all' as const, label: '両方', title: '小説家になろう・カクヨムをまとめて検索' },
                { id: 'narou' as const, label: 'なろう', title: '小説家になろうを検索' },
                { id: 'kakuyomu' as const, label: 'カクヨム', title: 'カクヨムを検索' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  title={s.title}
                  onClick={() => setSourceFilter(s.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                    sourceFilter === s.id ? 'bg-white text-black' : 'bg-white/[0.08] text-neutral-300 hover:bg-white/[0.14]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Other Novel Sites Selector (AlphaPolis / Everystar) */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="text-[11px] font-semibold text-neutral-400 mr-1">
              その他の小説サイト:
            </span>
            {[
              { id: 'alphapolis' as const, label: 'アルファポリス' },
              { id: 'estar' as const, label: 'エブリスタ' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSourceFilter(s.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                  sourceFilter === s.id
                    ? 'bg-amber-400 text-black border-amber-300'
                    : 'bg-white/[0.05] text-neutral-300 border-white/[0.1] hover:bg-white/[0.12]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearch} className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                sourceFilter === 'alphapolis'
                  ? 'アルファポリスで検索（空欄で年間ランキング）'
                  : sourceFilter === 'estar'
                    ? 'エブリスタで検索（空欄で人気ランキング）'
                    : 'タイトル・キーワード（空欄で人気ランキング）'
              }
              className="w-full pl-3.5 pr-24 py-2.5 rounded-lg bg-white/[0.07] border border-white/[0.1] text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-white/30"
            />
            <button
              type="submit"
              disabled={isLoadingSearch}
              className="absolute right-1.5 top-1.5 bottom-1.5 px-4 rounded-md bg-white hover:bg-neutral-200 text-black text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {isLoadingSearch ? '検索中...' : searchQuery.trim() ? '検索' : '人気作'}
            </button>
          </form>
        </div>

        {/* Direct URL Import */}
        <div className="p-4 rounded-xl bg-[#121212] border border-white/[0.08] space-y-3">
          <span className="text-xs font-bold text-neutral-200 flex items-center gap-1.5">
            <Link2 className="w-4 h-4 text-amber-400" />
            URLから直接読み込む
          </span>
          <form onSubmit={handleImportUrl} className="relative">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="なろう・カクヨム・アルファポリス・エブリスタのURL"
              className="w-full pl-3.5 pr-24 py-2.5 rounded-lg bg-white/[0.07] border border-white/[0.1] text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-white/30"
            />
            <button
              type="submit"
              disabled={isLoadingUrl || !urlInput.trim()}
              className="absolute right-1.5 top-1.5 bottom-1.5 px-4 rounded-md bg-white hover:bg-neutral-200 text-black text-xs font-bold cursor-pointer disabled:opacity-40"
            >
              {isLoadingUrl ? '読込中...' : '開く'}
            </button>
          </form>
          <p className="text-[11px] text-neutral-500">
            作品のトップURLでも、特定の話（エピソード）URLでもそのまま朗読できます
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
          {errorMsg}
        </div>
      )}

      {/* Bookshelf */}
      {bookshelf.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
            マイ本棚（しおり自動保存）
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {bookshelf.map((book) => {
              const savedEpIdx = book.lastReadChapterIdx ?? 0;
              const savedParaIdx = book.lastReadParagraphIdx ?? 0;
              return (
                <div
                  key={book.id}
                  onClick={() => handleOpenWork(book)}
                  className="p-3.5 rounded-xl bg-[#161616] hover:bg-[#1f1f1f] border border-white/[0.08] flex gap-3.5 cursor-pointer transition-colors group"
                >
                  <div className={`w-16 h-24 rounded-md bg-gradient-to-br ${book.coverGradient} p-2 flex flex-col justify-between shrink-0 shadow-lg border border-white/10`}>
                    <span className="text-[8px] font-bold uppercase tracking-wider text-white/75">
                      {sourceLabel(book.source)}
                    </span>
                    <span className="text-[10px] font-extrabold text-white line-clamp-3 leading-tight">
                      {book.title}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-white line-clamp-2 group-hover:underline">
                        {book.title}
                      </h3>
                      <p className="text-xs text-neutral-400 truncate mt-0.5">{book.author}</p>
                      <p className="text-[11px] text-amber-300 mt-1">
                        全{book.totalChapters}話 • 第{savedEpIdx + 1}話
                        {savedParaIdx > 0 ? ` (${savedParaIdx + 1}段落目)` : ''}から再開可能
                      </p>
                    </div>
                    <div className="flex items-center gap-2 pt-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={async () => {
                          let full = book;
                          const hasChapter = full.chapters?.some((c) => c.index === savedEpIdx);
                          if (!full.chapters || full.chapters.length === 0 || !hasChapter) {
                            const fetched = await fetchNovelWork(book.url, Math.floor(savedEpIdx / 100) + 1);
                            full = {
                              ...fetched,
                              lastReadChapterIdx: savedEpIdx,
                              lastReadParagraphIdx: savedParaIdx,
                            };
                          }
                          onStartChapter(full, savedEpIdx, savedParaIdx, true);
                          onOpenPlayer();
                        }}
                        className="px-3.5 py-1 rounded-full bg-white hover:bg-neutral-200 text-black text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        続きを聴く
                      </button>
                      <button
                        onClick={() => onRemoveBook(book.id)}
                        className="px-2.5 py-1 rounded-full bg-white/[0.08] hover:bg-red-500/20 text-neutral-300 hover:text-red-300 text-[11px] cursor-pointer"
                      >
                        削除
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search Results */}
      {searchResults.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
            検索結果 ({searchResults.length}作品)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {searchResults.map((book) => {
              const saved = isInBookshelf(book.id);
              return (
                <div
                  key={book.id}
                  onClick={() => handleOpenWork(book)}
                  className="p-4 rounded-xl bg-[#161616] hover:bg-[#202020] border border-white/[0.08] flex gap-3.5 cursor-pointer transition-colors group"
                >
                  <div className={`w-16 h-24 rounded-md bg-gradient-to-br ${book.coverGradient} p-2 flex flex-col justify-between shrink-0 shadow-lg border border-white/10`}>
                    <span className="text-[8px] font-bold text-white/80">{sourceLabel(book.source)}</span>
                    <span className="text-[10px] font-extrabold text-white line-clamp-3 leading-tight">
                      {book.title}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-white line-clamp-2 group-hover:underline">
                        {book.title}
                      </h3>
                      <p className="text-xs text-neutral-400 truncate mt-0.5">{book.author}</p>
                      {book.synopsis && (
                        <p className="text-[11px] text-neutral-500 line-clamp-2 mt-1 leading-relaxed">
                          {book.synopsis}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-2">
                      <span className="text-[11px] text-neutral-400">全{book.totalChapters}話</span>
                      <span className="text-xs font-semibold text-white flex items-center gap-0.5">
                        開く
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Selected Work TOC Sheet Modal */}
      {inspectWork && (
        <div
          onClick={() => setInspectWork(null)}
          className="fixed inset-0 z-[55] flex items-center justify-center p-4 bg-black/80 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#181818] border border-white/[0.1] rounded-2xl overflow-hidden flex flex-col max-h-[88vh] animate-scale-up"
          >
            <div className="p-5 border-b border-white/[0.08] flex gap-4 items-start bg-gradient-to-b from-[#231914] to-[#181818]">
              <div className={`w-20 h-28 rounded-lg bg-gradient-to-br ${inspectWork.coverGradient} p-2 flex flex-col justify-between shrink-0 shadow-xl border border-white/10`}>
                <span className="text-[9px] font-bold text-white/80">{sourceLabel(inspectWork.source)}</span>
                <span className="text-[11px] font-extrabold text-white line-clamp-3 leading-tight">{inspectWork.title}</span>
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-extrabold text-white leading-snug">{inspectWork.title}</h3>
                <p className="text-xs text-neutral-300 mt-1">{inspectWork.author} • 全{inspectWork.totalChapters}話</p>
                {inspectWork.synopsis && (
                  <p className="text-xs text-neutral-400 mt-2 line-clamp-3 leading-relaxed">{inspectWork.synopsis}</p>
                )}
                <div className="flex flex-wrap gap-2 mt-3">
                  <button
                    onClick={() => {
                      const startIdx = inspectWork.lastReadChapterIdx ?? 0;
                      onSaveBook(inspectWork);
                      onStartChapter(inspectWork, startIdx, inspectWork.lastReadParagraphIdx || 0, true);
                      setInspectWork(null);
                      onOpenPlayer();
                    }}
                    className="px-5 py-2 rounded-full bg-white hover:bg-neutral-200 text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    第{(inspectWork.lastReadChapterIdx ?? 0) + 1}話から朗読
                  </button>
                  <button
                    onClick={() => {
                      if (isInBookshelf(inspectWork.id)) {
                        onRemoveBook(inspectWork.id);
                      } else {
                        onSaveBook(inspectWork);
                      }
                    }}
                    className="px-4 py-2 rounded-full bg-white/[0.1] hover:bg-white/[0.18] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    {isInBookshelf(inspectWork.id) ? (
                      <>
                        <BookmarkCheck className="w-3.5 h-3.5 text-amber-400" />
                        本棚に追加済み
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-3.5 h-3.5" />
                        本棚に保存
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => handlePrefetchNext(inspectWork, inspectWork.lastReadChapterIdx ?? 0, 10)}
                    disabled={prefetchState.active}
                    className="px-4 py-2 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-50 text-emerald-200 border border-emerald-500/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    title="次の10話分をオフライン保存"
                  >
                    <Download className={`w-3.5 h-3.5 ${prefetchState.active ? 'animate-bounce' : ''}`} />
                    {prefetchState.active
                      ? `先読み中 ${prefetchState.done}/${prefetchState.total}`
                      : '次の10話を先読み保存'}
                  </button>
                  {cachedUrls.size > 0 && (
                    <span className="px-3 py-1.5 rounded-full bg-white/[0.06] text-[11px] text-emerald-300 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      保存済 {cachedUrls.size}話
                      <button
                        onClick={() => handleClearOfflineCache(inspectWork.id)}
                        className="ml-1 text-neutral-400 hover:text-red-300 cursor-pointer"
                        title="オフライン保存を削除"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Pagination if Narou work has > 100 chapters */}
            {inspectWork.totalPages && inspectWork.totalPages > 1 && (
              <div className="px-5 py-2.5 border-b border-white/[0.08] flex items-center gap-2 overflow-x-auto no-scrollbar">
                {Array.from({ length: inspectWork.totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={async () => {
                      const nextW = await fetchNovelWork(inspectWork.url, p);
                      setInspectWork({
                        ...nextW,
                        lastReadChapterIdx: inspectWork.lastReadChapterIdx,
                        lastReadParagraphIdx: inspectWork.lastReadParagraphIdx,
                      });
                      onLoadWorkPage(nextW, p);
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 cursor-pointer ${
                      (inspectWork.currentPage || 1) === p
                        ? 'bg-white text-black'
                        : 'bg-white/[0.08] text-neutral-300 hover:bg-white/[0.15]'
                    }`}
                  >
                    {(p - 1) * 100 + 1}〜{Math.min(p * 100, inspectWork.totalChapters)}話
                  </button>
                ))}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-3 divide-y divide-white/[0.06] no-scrollbar">
              {inspectWork.chapters.map((ch) => (
                <div
                  key={ch.url}
                  onClick={() => {
                    onSaveBook(inspectWork);
                    onStartChapter(inspectWork, ch.index, 0, true);
                    setInspectWork(null);
                    onOpenPlayer();
                  }}
                  className="py-2.5 px-3 rounded-lg hover:bg-white/[0.08] cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                      <span className="truncate">{ch.title}</span>
                      {cachedUrls.has(ch.url) && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold shrink-0">
                          保存済
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-neutral-400">{ch.numberLabel}</div>
                  </div>
                  <Play className="w-4 h-4 text-neutral-400 shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Full-screen Amazon Music / Audible Audiobook Player */}
      {isPlayerOpen && activeWork && activeChapter && (
        <div className="fixed inset-0 z-[65] flex flex-col bg-[#08080a] text-white animate-ytm-sheet-up select-none">
          {/* Header */}
          <div className="h-14 px-4 sm:px-6 flex items-center justify-between border-b border-white/[0.08] shrink-0">
            <button
              onClick={onClosePlayer}
              className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer"
              title="閉じる"
            >
              <ChevronDown className="w-6 h-6" />
            </button>
            <div className="text-center min-w-0 px-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                {sourceLabel(activeWork.source)} • オーディオブック
              </div>
              <div className="text-xs font-bold text-white truncate max-w-[240px] sm:max-w-md">
                {activeWork.title}
              </div>
            </div>
            <button
              onClick={onOpenMixer}
              className="px-3 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              title="BGMと同時再生"
            >
              <Layers className="w-3.5 h-3.5 text-[#ff0033]" />
              <span className="hidden sm:inline">BGM同時再生</span>
            </button>
          </div>

          {/* Main Reader + Controls Split */}
          <div className="flex-1 min-h-0 max-w-5xl w-full mx-auto px-4 sm:px-8 py-4 flex flex-col lg:grid lg:grid-cols-[340px_1fr] lg:gap-8">
            {/* Left: Cover & Transport */}
            <div className="flex flex-col justify-between shrink-0 lg:py-2 space-y-4">
              <div className="flex lg:flex-col items-center lg:items-start gap-4">
                <div className={`w-20 h-28 lg:w-52 lg:h-72 rounded-xl bg-gradient-to-br ${activeWork.coverGradient} p-3 lg:p-5 flex flex-col justify-between shrink-0 shadow-2xl border border-white/15 lg:mx-auto`}>
                  <span className="text-[9px] lg:text-xs font-bold text-white/75 uppercase tracking-wider">
                    {sourceLabel(activeWork.source)}
                  </span>
                  <div>
                    <div className="text-xs lg:text-lg font-extrabold text-white line-clamp-3 leading-snug">
                      {activeWork.title}
                    </div>
                    <div className="hidden lg:block text-xs text-white/70 mt-2 truncate">
                      {activeWork.author}
                    </div>
                  </div>
                </div>
                <div className="min-w-0 flex-1 lg:w-full">
                  <div className="text-xs text-amber-300 font-semibold">
                    第{activeChapter.chapterIdx + 1}話 / 全{activeWork.totalChapters}話
                  </div>
                  <h2 className="text-base lg:text-lg font-bold text-white line-clamp-2 mt-0.5">
                    {activeChapter.title}
                  </h2>
                  <p className="text-xs text-neutral-400 truncate mt-0.5">{activeWork.author}</p>
                </div>
              </div>

              {/* Audiobook Progress */}
              <div className="space-y-1">
                <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          ((activeParagraphIdx + 1) / Math.max(1, activeChapter.paragraphs.length)) * 100
                        )
                      )}%`,
                    }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-neutral-400 tabular-nums">
                  <span>段落 {activeParagraphIdx + 1}</span>
                  <span>全 {activeChapter.paragraphs.length} 段落</span>
                </div>
              </div>

              {/* Amazon Music Audiobook Transport */}
              <div className="flex items-center justify-between px-2">
                <button
                  onClick={() =>
                    onStartChapter(activeWork, Math.max(0, activeChapter.chapterIdx - 1), 0, isSpeaking)
                  }
                  disabled={activeChapter.chapterIdx <= 0}
                  className="w-10 h-10 rounded-full hover:bg-white/10 disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
                  title="前の話"
                >
                  <SkipBack className="w-5 h-5 fill-current" />
                </button>

                <button
                  onClick={() => onJumpParagraph(Math.max(0, activeParagraphIdx - 1))}
                  className="w-11 h-11 rounded-full hover:bg-white/10 flex flex-col items-center justify-center transition-colors cursor-pointer"
                  title="前の段落へ戻る"
                >
                  <RotateCcw className="w-5 h-5" />
                  <span className="text-[9px] font-bold -mt-0.5">前段</span>
                </button>

                <button
                  onClick={onToggleSpeak}
                  className="w-16 h-16 rounded-full bg-white hover:bg-neutral-200 active:bg-neutral-300 text-black flex items-center justify-center shadow-xl transition-colors cursor-pointer"
                >
                  <AnimatedPlayPauseIcon isPlaying={isSpeaking} className="w-8 h-8" />
                </button>

                <button
                  onClick={() =>
                    onJumpParagraph(
                      Math.min(Math.max(0, activeChapter.paragraphs.length - 1), activeParagraphIdx + 1)
                    )
                  }
                  className="w-11 h-11 rounded-full hover:bg-white/10 flex flex-col items-center justify-center transition-colors cursor-pointer"
                  title="次の段落へ進む"
                >
                  <RotateCw className="w-5 h-5" />
                  <span className="text-[9px] font-bold -mt-0.5">次段</span>
                </button>

                <button
                  onClick={() =>
                    onStartChapter(activeWork, activeChapter.chapterIdx + 1, 0, isSpeaking)
                  }
                  className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
                  title="次の話"
                >
                  <SkipForward className="w-5 h-5 fill-current" />
                </button>
              </div>

              {/* Speed, Sleep Timer, Voice, Auto-Next Chips */}
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={rate}
                  onChange={(e) => onRateChange(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-full bg-white/[0.08] text-xs font-bold text-white focus:outline-none cursor-pointer"
                  title="朗読速度"
                >
                  {[0.8, 1.0, 1.2, 1.4, 1.6, 1.8, 2.0].map((r) => (
                    <option key={r} value={r} className="bg-[#181818]">
                      速度 {r.toFixed(1)}x
                    </option>
                  ))}
                </select>

                <select
                  value={sleepTimerMode}
                  onChange={(e) => onSleepTimerChange(e.target.value as any)}
                  className="px-3 py-1.5 rounded-full bg-white/[0.08] text-xs font-semibold text-white focus:outline-none cursor-pointer"
                  title="スリープタイマー"
                >
                  <option value="off" className="bg-[#181818]">タイマー OFF</option>
                  <option value="5" className="bg-[#181818]">5分後に停止</option>
                  <option value="15" className="bg-[#181818]">15分後に停止</option>
                  <option value="30" className="bg-[#181818]">30分後に停止</option>
                  <option value="chapter" className="bg-[#181818]">この話の終わりまで</option>
                </select>

                <button
                  onClick={() => onAutoNextChange(!autoNextEpisode)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                    autoNextEpisode ? 'bg-amber-400 text-black' : 'bg-white/[0.08] text-neutral-300'
                  }`}
                >
                  連続朗読 {autoNextEpisode ? 'ON' : 'OFF'}
                </button>

                {voices.length > 0 && (
                  <select
                    value={voiceURI}
                    onChange={(e) => onVoiceURIChange(e.target.value)}
                    className="px-3 py-1.5 rounded-full bg-white/[0.08] text-xs text-white max-w-[150px] truncate focus:outline-none cursor-pointer"
                    title="音声"
                  >
                    <option value="" className="bg-[#181818]">標準音声</option>
                    {voices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI} className="bg-[#181818]">
                        {v.name}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  onClick={() => onPitchChange(pitch === 1.0 ? 0.9 : pitch === 0.9 ? 1.1 : 1.0)}
                  className="px-3 py-1.5 rounded-full bg-white/[0.08] text-xs text-neutral-200 cursor-pointer"
                  title="声の高さ"
                >
                  声の高さ {pitch.toFixed(1)}
                </button>

                <button
                  onClick={() => handlePrefetchNext(activeWork, activeChapter.chapterIdx + 1, 10)}
                  disabled={prefetchState.active}
                  className="px-3 py-1.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-50 text-emerald-200 border border-emerald-500/30 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  title="次の10話分をオフライン保存"
                >
                  <Download className="w-3.5 h-3.5" />
                  {prefetchState.active
                    ? `先読み ${prefetchState.done}/${prefetchState.total}`
                    : `オフライン先読み${cachedUrls.size > 0 ? ` (${cachedUrls.size}話済)` : ''}`}
                </button>
              </div>

              {/* Audiobook Narration Volume Slider */}
              <div className="p-3 rounded-xl bg-white/[0.05] border border-white/[0.08] space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-neutral-300">
                  <span>朗読の音量</span>
                  <span className="tabular-nums text-neutral-400">
                    {isNovelMuted ? 'ミュート' : `${novelVolume}%`}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={onToggleNovelMute}
                    className="w-7 h-7 rounded-full hover:bg-white/10 flex items-center justify-center text-neutral-300 hover:text-white shrink-0 transition-colors cursor-pointer"
                    title={isNovelMuted ? 'ミュート解除' : 'ミュート'}
                    aria-label={isNovelMuted ? 'ミュート解除' : 'ミュート'}
                  >
                    {isNovelMuted || novelVolume === 0 ? (
                      <VolumeX className="w-4 h-4 text-neutral-500" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-amber-400" />
                    )}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={isNovelMuted ? 0 : novelVolume}
                    onChange={(e) => onNovelVolumeChange(Number(e.target.value))}
                    className="flex-1 ytm-range"
                    aria-label="朗読の音量"
                  />
                </div>
              </div>

              {/* Simultaneous BGM Music Bar inside Audiobook Player */}
              {mainTrack && (
                <div className="p-3 rounded-xl bg-white/[0.05] border border-white/[0.08] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-bold text-[#ff0033]">同時再生中のBGM曲</div>
                      <div className="text-xs font-semibold text-white truncate">{mainTrack.title}</div>
                    </div>
                    <button
                      onClick={onToggleMainPlay}
                      className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                    >
                      <AnimatedPlayPauseIcon isPlaying={isMainPlaying} className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <Volume2 className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={mainVolume}
                      onChange={(e) => onMainVolumeChange(Number(e.target.value))}
                      className="flex-1 ytm-range"
                    />
                    <span className="text-[11px] text-neutral-400 tabular-nums w-8 text-right">{mainVolume}%</span>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Synchronized Novel Script & Chapter Selector */}
            <div className="flex-1 flex flex-col min-h-0 mt-4 lg:mt-0 bg-[#111115] rounded-2xl border border-white/[0.08] overflow-hidden">
              <div className="grid grid-cols-2 border-b border-white/[0.08] shrink-0">
                <button
                  onClick={() => setPlayerSubTab('reader')}
                  className={`py-3 text-xs font-bold flex items-center justify-center gap-1.5 relative cursor-pointer ${
                    playerSubTab === 'reader' ? 'text-white' : 'text-neutral-400'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  本文リーダー（タップで移動）
                  {playerSubTab === 'reader' && <span className="absolute bottom-0 left-6 right-6 h-[2px] bg-amber-400 rounded-full" />}
                </button>
                <button
                  onClick={() => setPlayerSubTab('chapters')}
                  className={`py-3 text-xs font-bold flex items-center justify-center gap-1.5 relative cursor-pointer ${
                    playerSubTab === 'chapters' ? 'text-white' : 'text-neutral-400'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  目次 ({activeWork.chapters.length}話)
                  {playerSubTab === 'chapters' && <span className="absolute bottom-0 left-6 right-6 h-[2px] bg-amber-400 rounded-full" />}
                </button>
              </div>

              {playerSubTab === 'reader' ? (
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 no-scrollbar">
                  {activeChapter.paragraphs.map((para, idx) => {
                    const isActive = idx === activeParagraphIdx;
                    return (
                      <div
                        key={idx}
                        ref={isActive ? activeParagraphRef : undefined}
                        onClick={() => onJumpParagraph(idx)}
                        className={`p-3 rounded-xl text-sm sm:text-[15px] leading-relaxed cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-amber-400/15 border border-amber-400/40 text-white font-semibold'
                            : idx < activeParagraphIdx
                            ? 'text-neutral-500 hover:text-neutral-200 hover:bg-white/[0.04]'
                            : 'text-neutral-200 hover:bg-white/[0.05]'
                        }`}
                      >
                        {para}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto p-3 divide-y divide-white/[0.06] no-scrollbar">
                  {activeWork.chapters.map((ch) => {
                    const isCur = ch.index === activeChapter.chapterIdx;
                    return (
                      <div
                        key={ch.url}
                        onClick={() => {
                          onStartChapter(activeWork, ch.index, 0, true);
                          setPlayerSubTab('reader');
                        }}
                        className={`py-2.5 px-3 rounded-lg cursor-pointer flex items-center justify-between gap-3 ${
                          isCur ? 'bg-amber-400/15 text-amber-300' : 'hover:bg-white/[0.06] text-neutral-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{ch.title}</div>
                          <div className="text-[11px] text-neutral-400">{ch.numberLabel}</div>
                        </div>
                        {isCur && <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
