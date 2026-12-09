import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Heart,
  Sliders,
  FileText,
  Disc,
  ListMusic,
  ChevronDown,
  Sparkles,
  ShieldCheck,
  Moon,
  Download,
  ChevronRight,
  User,
  ListPlus,
  Info,
  Radio,
} from 'lucide-react';
import { Track } from '../types/music';
import { findActiveLyricIndex } from '../utils/lyricsExtractor';
import { requestWakeLock, releaseWakeLock } from '../utils/backgroundAudioKeepAlive';
import { downloadVerifiedApk } from '../utils/apkDownloader';
import { useMainPlaybackClock } from '../utils/playbackClock';
import { AnimatedPlayPauseIcon } from './AnimatedPlayPauseIcon';

interface MaterialPlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime?: number;
  duration?: number;
  volume: number;
  isMuted: boolean;
  shuffleMode: 'off' | 'human' | 'standard';
  repeatMode: 'off' | 'all' | 'one';
  queue: Track[];
  currentQueueIndex: number;
  isLiked: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSeek: (seconds: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onToggleRepeat: () => void;
  onToggleLike: () => void;
  onOpenEqualizer: () => void;
  onSelectQueueTrack: (index: number) => void;
  onOpenPocketMode?: () => void;
  onOpenArtist?: (artistName: string) => void;
  audioEngineMode?: 'native_stream' | 'youtube_embed';
  onOpenAddToPlaylist?: (track: Track) => void;
}

export const MaterialPlayerModal: React.FC<MaterialPlayerModalProps> = ({
  isOpen,
  onClose,
  currentTrack,
  isPlaying,
  currentTime: propCurrentTime,
  duration: propDuration,
  volume,
  isMuted,
  shuffleMode,
  repeatMode,
  queue,
  currentQueueIndex,
  isLiked,
  onTogglePlay,
  onNext,
  onPrevious,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onToggleRepeat,
  onToggleLike,
  onOpenEqualizer,
  onSelectQueueTrack,
  onOpenPocketMode,
  onOpenArtist,
  audioEngineMode = 'youtube_embed',
  onOpenAddToPlaylist,
}) => {
  const clock = useMainPlaybackClock();
  const currentTime = propCurrentTime ?? clock.currentTime;
  const duration = propDuration ?? (clock.duration || currentTrack?.duration || 0);
  // Desktop right panel always displays queue / lyrics / details
  const [rightTab, setRightTab] = useState<'queue' | 'lyrics' | 'details'>('queue');
  // Mobile view switcher ('player' shows artwork & controls; others show full sheet)
  const [mobilePanel, setMobilePanel] = useState<'player' | 'queue' | 'lyrics' | 'details'>('player');
  const [isVinylMode, setIsVinylMode] = useState(false);
  const [isWakeLockActive, setIsWakeLockActive] = useState(false);
  const lyricsContainerRef = useRef<HTMLDivElement>(null);
  const mobileLyricsRef = useRef<HTMLDivElement>(null);

  const toggleWakeLock = async () => {
    if (isWakeLockActive) {
      releaseWakeLock();
      setIsWakeLockActive(false);
    } else {
      const ok = await requestWakeLock();
      setIsWakeLockActive(ok);
    }
  };

  const activeLyricIndex = findActiveLyricIndex(currentTrack?.syncedLyrics, currentTime);

  // Auto-scroll active lyric into view
  useEffect(() => {
    if (activeLyricIndex < 0) return;
    if (rightTab === 'lyrics' && lyricsContainerRef.current) {
      const activeEl = lyricsContainerRef.current.children[activeLyricIndex] as HTMLElement;
      if (activeEl) activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (mobilePanel === 'lyrics' && mobileLyricsRef.current) {
      const activeEl = mobileLyricsRef.current.children[activeLyricIndex] as HTMLElement;
      if (activeEl) activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeLyricIndex, rightTab, mobilePanel]);

  if (!isOpen || !currentTrack) return null;

  const formatTime = (secs: number) => {
    const safe = Number.isFinite(secs) && secs >= 0 ? secs : 0;
    const m = Math.floor(safe / 60);
    const s = Math.floor(safe % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const progressPercent = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  const renderPanelContent = (tab: 'queue' | 'lyrics' | 'details', refForLyrics?: React.RefObject<HTMLDivElement | null>) => {
    if (tab === 'queue') {
      return (
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5 no-scrollbar">
          <div className="px-2 pb-2 flex items-center justify-between text-[11px] text-neutral-400">
            <span>再生リスト ({queue.length}曲)</span>
            <span className="text-neutral-500">
              {shuffleMode === 'human' ? '人間的シャッフル' : shuffleMode === 'standard' ? 'シャッフル' : '通常再生'}
            </span>
          </div>
          {queue.map((track, idx) => {
            const isCurrent = idx === currentQueueIndex;
            return (
              <div
                key={`${track.id}-${idx}`}
                onClick={() => onSelectQueueTrack(idx)}
                className={`px-2.5 py-2 rounded-lg transition-colors cursor-pointer flex items-center justify-between group ${
                  isCurrent ? 'bg-white/[0.1] text-white' : 'hover:bg-white/[0.06] text-neutral-200'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="relative w-10 h-10 rounded-[4px] overflow-hidden shrink-0 bg-neutral-900">
                    <img
                      src={track.thumbnail}
                      alt={track.title}
                      className="w-full h-full object-cover"
                    />
                    {isCurrent && isPlaying && (
                      <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                        <div className="h-4 flex items-end gap-[2px]">
                          <span className="w-[3px] bg-white rounded-full eq-bar-1" />
                          <span className="w-[3px] bg-white rounded-full eq-bar-2" />
                          <span className="w-[3px] bg-white rounded-full eq-bar-3" />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className={`text-[13px] font-medium truncate ${isCurrent ? 'text-white font-semibold' : 'text-neutral-100'}`}>
                      {track.title}
                    </div>
                    <div className="text-[12px] text-neutral-400 truncate mt-0.5">
                      {track.artist}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0 ml-2">
                  {onOpenAddToPlaylist && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenAddToPlaylist(track);
                      }}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                      title="プレイリストに追加"
                    >
                      <ListPlus className="w-4 h-4" />
                    </button>
                  )}
                  <span className="text-[12px] text-neutral-500 tabular-nums w-9 text-right">
                    {track.durationText || formatTime(track.duration)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    if (tab === 'lyrics') {
      return (
        <div
          ref={refForLyrics}
          className="flex-1 overflow-y-auto px-6 py-8 space-y-6 no-scrollbar scroll-smooth"
        >
          {currentTrack.syncedLyrics && currentTrack.syncedLyrics.length > 0 ? (
            currentTrack.syncedLyrics.map((line, idx) => {
              const isActive = idx === activeLyricIndex;
              const isPast = idx < activeLyricIndex;
              return (
                <div
                  key={idx}
                  onClick={() => onSeek(line.time)}
                  className={`cursor-pointer transition-all duration-300 leading-relaxed tracking-tight ${
                    isActive
                      ? 'text-white text-xl sm:text-2xl font-bold'
                      : isPast
                      ? 'text-white/40 text-base sm:text-lg font-medium hover:text-white/75'
                      : 'text-white/55 text-base sm:text-lg font-medium hover:text-white/85'
                  }`}
                >
                  {line.text}
                </div>
              );
            })
          ) : (
            <div className="py-20 text-center text-neutral-400 text-sm">
              この楽曲の同期歌詞データはありません
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4 no-scrollbar">
        {/* Artist Card Shortcut */}
        {onOpenArtist && (
          <div
            onClick={() => onOpenArtist(currentTrack.artist)}
            className="p-4 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] transition-colors cursor-pointer flex items-center justify-between group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                <img src={currentTrack.thumbnail} alt={currentTrack.artist} className="w-full h-full object-cover" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-neutral-400">アーティスト</div>
                <div className="text-sm font-bold text-white truncate">{currentTrack.artist}</div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-neutral-400 group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0" />
          </div>
        )}

        {/* Audio Engine Specs */}
        <div className="p-4 rounded-xl bg-white/[0.04] border border-white/[0.08] space-y-3">
          <div className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">オーディオ情報</div>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-neutral-400">音質マスター</span>
              <span className="text-white font-medium">{currentTrack.audioBitrate || 'Hi-Res 256kbps'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-400">再生エンジン</span>
              <span className="text-emerald-400 font-medium flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {audioEngineMode === 'native_stream' ? 'バックグラウンド高音質ストリーム' : 'YouTube Direct Audio'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-400">アルバム</span>
              <span className="text-neutral-200 truncate max-w-[180px]">{currentTrack.album || 'シングル'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-400">ジャンル</span>
              <span className="text-neutral-200">{currentTrack.genre || 'Music'}</span>
            </div>
          </div>
        </div>

        {/* Quick Tools */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={onOpenEqualizer}
            className="p-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-left transition-colors cursor-pointer"
          >
            <Sliders className="w-4 h-4 text-white mb-1.5" />
            <div className="text-xs font-semibold text-white">イコライザー</div>
            <div className="text-[11px] text-neutral-400 mt-0.5">5バンドEQ・空間音響</div>
          </button>

          {onOpenPocketMode && (
            <button
              onClick={onOpenPocketMode}
              className="p-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-left transition-colors cursor-pointer"
            >
              <Moon className="w-4 h-4 text-white mb-1.5" />
              <div className="text-xs font-semibold text-white">ポケット消灯再生</div>
              <div className="text-[11px] text-neutral-400 mt-0.5">OLED省電力ロック</div>
            </button>
          )}

          <button
            onClick={toggleWakeLock}
            className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
              isWakeLockActive
                ? 'bg-emerald-500/15 border-emerald-500/40'
                : 'bg-white/[0.05] hover:bg-white/[0.1] border-white/[0.08]'
            }`}
          >
            <ShieldCheck className={`w-4 h-4 mb-1.5 ${isWakeLockActive ? 'text-emerald-400' : 'text-white'}`} />
            <div className="text-xs font-semibold text-white">
              {isWakeLockActive ? 'スリープ防止 ON' : 'スリープ防止'}
            </div>
            <div className="text-[11px] text-neutral-400 mt-0.5">連続再生を維持</div>
          </button>

          <button
            onClick={() => downloadVerifiedApk()}
            className="p-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-left transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-white mb-1.5" />
            <div className="text-xs font-semibold text-white">Android APK</div>
            <div className="text-[11px] text-neutral-400 mt-0.5">アプリ版を直接保存</div>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#030303] text-white animate-ytm-sheet-up select-none overflow-hidden">
      {/* Lightweight GPU-Friendly Album-Art Atmosphere */}
      <div
        className="absolute inset-0 pointer-events-none bg-cover bg-center scale-110 blur-2xl opacity-30 transform-gpu"
        style={{ backgroundImage: `url(${currentTrack.thumbnail})` }}
      />
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/60 via-[#030303]/80 to-[#030303]" />

      {/* Top Header Bar */}
      <div className="relative z-10 flex items-center justify-between px-4 sm:px-6 h-16 shrink-0">
        <button
          onClick={onClose}
          className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10 text-white/90 hover:text-white transition-colors cursor-pointer"
          title="閉じる"
          aria-label="閉じる"
        >
          <ChevronDown className="w-6 h-6" />
        </button>

        {/* YouTube Music Style Pill Mode Toggle: 曲 / ターンテーブル */}
        <div className="flex items-center p-1 rounded-full bg-white/[0.08] border border-white/[0.08] backdrop-blur-md">
          <button
            onClick={() => {
              setIsVinylMode(false);
              setMobilePanel('player');
            }}
            className={`px-4 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              !isVinylMode
                ? 'bg-white text-black shadow-sm'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            曲
          </button>
          <button
            onClick={() => {
              setIsVinylMode(true);
              setMobilePanel('player');
            }}
            className={`px-4 py-1 rounded-full text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer ${
              isVinylMode
                ? 'bg-white text-black shadow-sm'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            <Disc className="w-3.5 h-3.5" />
            ターンテーブル
          </button>
        </div>

        <div className="flex items-center gap-1">
          {onOpenPocketMode && (
            <button
              onClick={onOpenPocketMode}
              className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10 text-neutral-300 hover:text-white transition-colors cursor-pointer"
              title="ポケット消灯再生モード"
            >
              <Moon className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={onOpenEqualizer}
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10 text-neutral-300 hover:text-white transition-colors cursor-pointer"
            title="イコライザー設定"
          >
            <Sliders className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Content: Responsive Desktop Split / Mobile Fullscreen */}
      <div className="relative z-10 flex-1 min-h-0 w-full max-w-6xl mx-auto px-5 sm:px-8 pb-4 lg:pb-8 flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_440px] lg:gap-10">
        {/* LEFT COLUMN (Always visible on Desktop; visible on Mobile when mobilePanel === 'player') */}
        <div
          className={`flex-1 flex flex-col justify-between lg:justify-center max-w-md lg:max-w-lg mx-auto w-full min-h-0 ${
            mobilePanel !== 'player' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Artwork / Vinyl Display */}
          <div className="flex-1 lg:flex-none flex items-center justify-center py-3 sm:py-4 min-h-0">
            <div
              className={`relative w-full max-w-[290px] sm:max-w-[350px] lg:max-w-[380px] aspect-square flex items-center justify-center transform-gpu transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isPlaying ? 'scale-100 opacity-100' : 'scale-[0.88] opacity-90'
              }`}
            >
              {isVinylMode ? (
                <div
                  key={`vinyl-${currentTrack.id}`}
                  className={`w-full h-full rounded-full bg-neutral-950 border-[6px] border-neutral-800/90 shadow-[0_24px_70px_rgba(0,0,0,0.85)] flex items-center justify-center cursor-pointer animate-ytm-pop ${
                    isPlaying ? 'animate-spin-slow' : 'animate-spin-paused'
                  }`}
                  onClick={() => setIsVinylMode(false)}
                  style={{
                    backgroundImage:
                      'radial-gradient(circle, #262626 2px, transparent 3px), repeating-radial-gradient(circle, #111111 0, #111111 4px, #1e1e1e 5px, #111111 6px)',
                  }}
                >
                  <img
                    src={currentTrack.thumbnail}
                    alt={currentTrack.title}
                    className="w-[42%] h-[42%] rounded-full object-cover border-2 border-white/20 shadow-lg"
                  />
                  <div className="absolute w-5 h-5 rounded-full bg-[#030303] border border-white/30" />
                </div>
              ) : (
                <div
                  key={`art-${currentTrack.id}`}
                  onClick={() => setIsVinylMode(true)}
                  className="w-full h-full rounded-xl overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.8)] bg-neutral-900 cursor-pointer relative group animate-ytm-pop"
                >
                  <img
                    src={currentTrack.thumbnail}
                    alt={currentTrack.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Track Info, Artist Button & Primary Controls */}
          <div className="w-full shrink-0 space-y-4 pt-2">
            {/* Title + Artist + Like / Add to Playlist */}
            <div className="flex items-start justify-between gap-3">
              <div key={`meta-${currentTrack.id}`} className="min-w-0 flex-1 animate-ytm-pop">
                <h2 className="text-xl sm:text-2xl font-bold text-white truncate tracking-tight leading-snug">
                  {currentTrack.title}
                </h2>
                {onOpenArtist ? (
                  <button
                    type="button"
                    onClick={() => onOpenArtist(currentTrack.artist)}
                    className="inline-flex items-center gap-1 mt-1 text-sm sm:text-[15px] font-medium text-neutral-300 hover:text-white transition-colors cursor-pointer group/artist max-w-full"
                    title={`${currentTrack.artist}のアーティストページを見る`}
                  >
                    <span className="truncate group-hover/artist:underline">{currentTrack.artist}</span>
                    <ChevronRight className="w-4 h-4 text-neutral-400 group-hover/artist:text-white group-hover/artist:translate-x-0.5 transition-all shrink-0" />
                  </button>
                ) : (
                  <p className="text-sm sm:text-[15px] text-neutral-400 truncate mt-1">{currentTrack.artist}</p>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0 pt-0.5">
                {onOpenAddToPlaylist && (
                  <button
                    onClick={() => onOpenAddToPlaylist(currentTrack)}
                    className="w-10 h-10 rounded-full flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    title="プレイリストに追加"
                    aria-label="プレイリストに追加"
                  >
                    <ListPlus className="w-5 h-5" />
                  </button>
                )}
                <button
                  onClick={onToggleLike}
                  className="w-10 h-10 rounded-full flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/10 transition-[transform,background-color,color] duration-150 active:scale-90 cursor-pointer"
                  title={isLiked ? 'お気に入り解除' : 'お気に入り'}
                >
                  <Heart
                    key={isLiked ? 'liked' : 'unliked'}
                    className={`w-5 h-5 ${isLiked ? 'fill-[#ff0033] text-[#ff0033] animate-ytm-like' : ''}`}
                  />
                </button>
              </div>
            </div>

            {/* Horizontal YouTube Music Style Quick Pill Chips */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {onOpenArtist && (
                <button
                  onClick={() => onOpenArtist(currentTrack.artist)}
                  className="px-3 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-xs font-medium text-white flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                >
                  <User className="w-3.5 h-3.5" />
                  アーティストページ
                </button>
              )}
              {onOpenAddToPlaylist && (
                <button
                  onClick={() => onOpenAddToPlaylist(currentTrack)}
                  className="px-3 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-xs font-medium text-white flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                >
                  <ListPlus className="w-3.5 h-3.5" />
                  保存
                </button>
              )}
              <button
                onClick={toggleWakeLock}
                className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
                  isWakeLockActive
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-white/[0.08] hover:bg-white/[0.15] text-neutral-200'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {isWakeLockActive ? '常時再生中' : 'スリープ防止'}
              </button>
              <span className="px-3 py-1.5 rounded-full bg-white/[0.06] text-[11px] font-medium text-neutral-300 flex items-center gap-1.5 shrink-0">
                <Radio className="w-3 h-3 text-[#ff0033]" />
                {audioEngineMode === 'native_stream' ? '高音質バックグラウンド' : '256kbps Master'}
              </span>
            </div>

            {/* Crisp Interactive Seek Progress Bar */}
            <div className="pt-1">
              <div
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const clickX = e.clientX - rect.left;
                  const ratio = Math.max(0, Math.min(1, clickX / rect.width));
                  onSeek(ratio * duration);
                }}
                className="w-full py-2 cursor-pointer group/seek"
              >
                <div className="w-full h-1 group-hover/seek:h-1.5 bg-white/20 rounded-full relative transition-all">
                  <div
                    className="h-full bg-white rounded-full relative"
                    style={{ width: `${progressPercent}%` }}
                  >
                    <span className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-md scale-90 group-hover/seek:scale-110 transition-transform" />
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] font-medium text-neutral-400 tabular-nums -mt-0.5">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Playback Transport Bar */}
            <div className="flex items-center justify-between px-1 pt-0.5">
              {/* Shuffle */}
              <div className="relative group">
                <button
                  onClick={onToggleShuffle}
                  className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors relative cursor-pointer ${
                    shuffleMode !== 'off' ? 'text-white' : 'text-neutral-500 hover:text-neutral-200'
                  }`}
                >
                  <Shuffle className="w-5 h-5" />
                  {shuffleMode === 'human' && (
                    <span className="absolute top-1.5 right-1 text-[8px] font-bold px-1 rounded bg-white text-black leading-tight">
                      人
                    </span>
                  )}
                  {shuffleMode !== 'off' && (
                    <span className="w-1 h-1 rounded-full bg-white absolute bottom-1.5" />
                  )}
                </button>
                <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block z-30 w-48 p-2.5 bg-[#212121] border border-white/10 rounded-xl text-[11px] text-neutral-200 shadow-2xl">
                  {shuffleMode === 'human'
                    ? '人間的シャッフル: 同じアーティストの連続再生を自動で回避'
                    : shuffleMode === 'standard'
                    ? '通常シャッフル: ランダム再生'
                    : 'シャッフル OFF'}
                </div>
              </div>

              {/* Previous */}
              <button
                onClick={onPrevious}
                className="w-12 h-12 rounded-full flex items-center justify-center text-white hover:bg-white/10 active:scale-90 active:-translate-x-0.5 transition-[transform,background-color] duration-150 cursor-pointer"
                aria-label="前の曲"
              >
                <SkipBack className="w-7 h-7 fill-current" />
              </button>

              {/* Iconic Pure White Play/Pause Circle with Material You shape morph */}
              <button
                onClick={onTogglePlay}
                className={`w-16 h-16 sm:w-[68px] sm:h-[68px] bg-white hover:bg-neutral-200 text-black flex items-center justify-center shadow-[0_8px_30px_rgba(0,0,0,0.45)] transition-[border-radius,transform,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-90 cursor-pointer ${
                  isPlaying ? 'rounded-[22px]' : 'rounded-full'
                }`}
                aria-label={isPlaying ? '一時停止' : '再生'}
              >
                <AnimatedPlayPauseIcon isPlaying={isPlaying} className="w-7 h-7" playOffsetClass="translate-x-[2px]" />
              </button>

              {/* Next */}
              <button
                onClick={onNext}
                className="w-12 h-12 rounded-full flex items-center justify-center text-white hover:bg-white/10 active:scale-90 active:translate-x-0.5 transition-[transform,background-color] duration-150 cursor-pointer"
                aria-label="次の曲"
              >
                <SkipForward className="w-7 h-7 fill-current" />
              </button>

              {/* Repeat */}
              <div className="relative group">
                <button
                  onClick={onToggleRepeat}
                  className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors relative cursor-pointer ${
                    repeatMode !== 'off' ? 'text-white' : 'text-neutral-500 hover:text-neutral-200'
                  }`}
                >
                  {repeatMode === 'one' ? <Repeat1 className="w-5 h-5" /> : <Repeat className="w-5 h-5" />}
                  {repeatMode !== 'off' && (
                    <span className="w-1 h-1 rounded-full bg-white absolute bottom-1.5" />
                  )}
                </button>
                <div className="absolute bottom-full right-0 mb-2 hidden group-hover:block z-30 w-40 p-2 bg-[#212121] border border-white/10 rounded-xl text-[11px] text-neutral-200 shadow-2xl text-center">
                  {repeatMode === 'one'
                    ? '1曲リピート ON'
                    : repeatMode === 'all'
                    ? '全曲リピート ON'
                    : 'リピート OFF'}
                </div>
              </div>
            </div>

            {/* Volume Row */}
            <div className="hidden sm:flex items-center gap-3 pt-1">
              <button
                onClick={onToggleMute}
                className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                aria-label="ミュート"
              >
                {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min="0"
                max="100"
                value={isMuted ? 0 : volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                className="w-full ytm-range"
              />
              <span className="text-[11px] text-neutral-400 tabular-nums w-8 text-right">
                {isMuted ? 0 : volume}%
              </span>
            </div>
          </div>
        </div>

        {/* MOBILE EXPANDED PANEL (Queue / Lyrics / Details) */}
        {mobilePanel !== 'player' && (
          <div className="lg:hidden flex-1 flex flex-col min-h-0 bg-[#121212] rounded-2xl border border-white/[0.08] overflow-hidden mb-2">
            {/* Compact Mini Track Header inside Mobile Panel */}
            <div
              onClick={() => setMobilePanel('player')}
              className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img src={currentTrack.thumbnail} alt="" className="w-10 h-10 rounded-[4px] object-cover shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">{currentTrack.title}</div>
                  <div className="text-[11px] text-neutral-400 truncate">{currentTrack.artist}</div>
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onTogglePlay();
                }}
                className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center shrink-0 active:scale-90 transition-transform duration-150"
              >
                <AnimatedPlayPauseIcon isPlaying={isPlaying} className="w-4 h-4" playOffsetClass="translate-x-[1px]" />
              </button>
            </div>
            <div key={`mpanel-${mobilePanel}`} className="flex-1 flex flex-col min-h-0 animate-ytm-tab-in">
              {renderPanelContent(mobilePanel, mobileLyricsRef)}
            </div>
          </div>
        )}

        {/* RIGHT COLUMN (DESKTOP): YouTube Music Signature 3-Tab Up Next / Lyrics / Details */}
        <div className="hidden lg:flex flex-col min-h-0 bg-[#111111]/92 rounded-2xl border border-white/[0.08] overflow-hidden">
          <div className="grid grid-cols-3 border-b border-white/[0.08] shrink-0">
            {[
              { id: 'queue' as const, label: '次に再生' },
              { id: 'lyrics' as const, label: '歌詞' },
              { id: 'details' as const, label: '関連・詳細' },
            ].map((tab) => {
              const active = rightTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setRightTab(tab.id)}
                  className={`py-3.5 text-xs font-bold uppercase tracking-wider transition-colors relative cursor-pointer ${
                    active ? 'text-white' : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {tab.label}
                  {active && (
                    <span className="absolute bottom-0 left-4 right-4 h-[2px] bg-white rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
          <div key={`rtab-${rightTab}`} className="flex-1 flex flex-col min-h-0 animate-ytm-tab-in">
            {renderPanelContent(rightTab, lyricsContainerRef)}
          </div>
        </div>

        {/* MOBILE BOTTOM SHEET TABS (YouTube Music Android style: 次に再生 | 歌詞 | 詳細) */}
        <div className="lg:hidden grid grid-cols-3 border-t border-white/[0.1] pt-2 pb-1 shrink-0 mt-2">
          {[
            { id: 'queue' as const, label: '次に再生', icon: <ListMusic className="w-4 h-4" /> },
            { id: 'lyrics' as const, label: '歌詞', icon: <FileText className="w-4 h-4" /> },
            { id: 'details' as const, label: '関連・詳細', icon: <Info className="w-4 h-4" /> },
          ].map((tab) => {
            const active = mobilePanel === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setMobilePanel(active ? 'player' : tab.id)}
                className={`py-2 text-xs font-bold tracking-wide transition-colors flex items-center justify-center gap-1.5 rounded-lg cursor-pointer ${
                  active ? 'text-white bg-white/10' : 'text-neutral-400 hover:text-white'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
