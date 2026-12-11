import React from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  ListPlus,
  Heart,
  Volume2,
  VolumeX,
  Repeat,
  Repeat1,
  Shuffle,
  ChevronUp,
} from 'lucide-react';
import { Track } from '../types/music';
import { useMainPlaybackClock } from '../utils/playbackClock';
import { AnimatedPlayPauseIcon } from './AnimatedPlayPauseIcon';

interface BottomPlayerBarProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime?: number;
  duration?: number;
  onTogglePlay: (e: React.MouseEvent) => void;
  onNext: (e: React.MouseEvent) => void;
  onPrevious?: (e: React.MouseEvent) => void;
  onSeek?: (seconds: number) => void;
  onClickBar: () => void;
  onOpenArtist?: (artistName: string) => void;
  onOpenAddToPlaylist?: (track: Track) => void;
  isLiked?: boolean;
  onToggleLike?: (e: React.MouseEvent) => void;
  volume?: number;
  isMuted?: boolean;
  onVolumeChange?: (vol: number) => void;
  onToggleMute?: (e: React.MouseEvent) => void;
  shuffleMode?: 'off' | 'human' | 'standard';
  repeatMode?: 'off' | 'all' | 'one';
  onToggleShuffle?: (e: React.MouseEvent) => void;
  onToggleRepeat?: (e: React.MouseEvent) => void;
}

export const BottomPlayerBar: React.FC<BottomPlayerBarProps> = ({
  currentTrack,
  isPlaying,
  currentTime: propCurrentTime,
  duration: propDuration,
  onTogglePlay,
  onNext,
  onPrevious,
  onSeek,
  onClickBar,
  onOpenArtist,
  onOpenAddToPlaylist,
  isLiked = false,
  onToggleLike,
  volume = 85,
  isMuted = false,
  onVolumeChange,
  onToggleMute,
  shuffleMode = 'off',
  repeatMode = 'off',
  onToggleShuffle,
  onToggleRepeat,
}) => {
  const clock = useMainPlaybackClock();
  const currentTime = propCurrentTime ?? clock.currentTime;
  const duration = propDuration ?? (clock.duration || currentTrack?.duration || 0);

  if (!currentTrack) return null;

  const isLive = Boolean(currentTrack.isLive);
  const progressPercent = isLive
    ? 100
    : duration > 0
    ? Math.min(100, Math.max(0, (currentTime / duration) * 100))
    : 0;

  const formatTime = (secs: number) => {
    const safe = Number.isFinite(secs) && secs >= 0 ? secs : 0;
    const m = Math.floor(safe / 60);
    const s = Math.floor(safe % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!onSeek || duration <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(ratio * duration);
  };

  return (
    <div
      onClick={onClickBar}
      className="fixed bottom-16 md:bottom-0 left-0 right-0 z-40 bg-[#212121] border-t border-white/[0.08] cursor-pointer select-none transition-colors hover:bg-[#262626]"
    >
      {/* YouTube Music Iconic Top Red Progress Scrubber */}
      <div
        onClick={handleProgressClick}
        className="group/prog absolute -top-[2px] left-0 right-0 h-[10px] -translate-y-[4px] flex items-center cursor-pointer z-20"
        title="再生位置を移動"
      >
        <div className="w-full h-[2px] group-hover/prog:h-[4px] bg-white/15 transition-[height] duration-150 relative">
          <div
            className="h-full bg-[#ff0033] transition-[width] duration-200 ease-linear relative"
            style={{ width: `${progressPercent}%` }}
          >
            <span className="hidden md:block absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-3 h-3 rounded-full bg-[#ff0033] opacity-0 group-hover/prog:opacity-100 scale-75 group-hover/prog:scale-100 transition-all shadow-md" />
          </div>
        </div>
      </div>

      {/* MOBILE MINI PLAYER (< md) */}
      <div className="md:hidden h-[60px] px-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="relative w-10 h-10 rounded-[4px] overflow-hidden shrink-0 bg-neutral-900 shadow-sm">
            <img
              src={currentTrack.thumbnail}
              alt={currentTrack.title}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold text-white truncate leading-tight flex items-center gap-1.5">
              {isLive && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#ff0033] text-[9px] font-extrabold text-white shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  LIVE
                </span>
              )}
              <span className="truncate">{currentTrack.title}</span>
            </div>
            <div className="text-[12px] text-neutral-400 truncate mt-0.5">
              {currentTrack.artist}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
          {onOpenAddToPlaylist && (
            <button
              onClick={() => onOpenAddToPlaylist(currentTrack)}
              className="w-9 h-9 rounded-full flex items-center justify-center text-neutral-300 hover:text-white active:bg-white/10 transition-colors"
              title="プレイリストに追加"
              aria-label="プレイリストに追加"
            >
              <ListPlus className="w-[19px] h-[19px]" />
            </button>
          )}
          <button
            onClick={onTogglePlay}
            className="w-10 h-10 rounded-full flex items-center justify-center text-white active:bg-white/10 transition-colors"
            title={isPlaying ? '一時停止' : '再生'}
            aria-label={isPlaying ? '一時停止' : '再生'}
          >
            <AnimatedPlayPauseIcon isPlaying={isPlaying} className="w-5 h-5" />
          </button>
          <button
            onClick={onNext}
            className="w-9 h-9 rounded-full flex items-center justify-center text-neutral-300 hover:text-white active:bg-white/10 transition-colors"
            title="次の曲"
            aria-label="次の曲"
          >
            <SkipForward className="w-[19px] h-[19px] fill-current" />
          </button>
        </div>
      </div>

      {/* DESKTOP YOUTUBE MUSIC PLAYER BAR (md+) */}
      <div className="hidden md:grid grid-cols-[240px_1fr_240px] lg:grid-cols-[280px_1fr_280px] items-center h-[72px] px-4 lg:px-6 gap-4">
        {/* Left: Playback Transport & Time */}
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          {onPrevious && (
            <button
              onClick={onPrevious}
              className="w-9 h-9 rounded-full flex items-center justify-center text-neutral-200 hover:text-white hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer"
              title="前の曲"
            >
              <SkipBack className="w-4 h-4 fill-current" />
            </button>
          )}

          <button
            onClick={onTogglePlay}
            className="w-10 h-10 rounded-full flex items-center justify-center text-white hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer"
            title={isPlaying ? '一時停止' : '再生'}
          >
            <AnimatedPlayPauseIcon isPlaying={isPlaying} className="w-6 h-6" />
          </button>

          <button
            onClick={onNext}
            className="w-9 h-9 rounded-full flex items-center justify-center text-neutral-200 hover:text-white hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer"
            title="次の曲"
          >
            <SkipForward className="w-4 h-4 fill-current" />
          </button>

          {isLive ? (
            <span className="ml-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#ff0033]/20 border border-[#ff0033]/40 text-[11px] font-bold text-[#ff4d6d]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ff0033] animate-pulse" />
              LIVE
            </span>
          ) : (
            <span className="ml-2 text-[12px] font-medium text-neutral-400 tabular-nums tracking-tight">
              {formatTime(currentTime)} <span className="text-neutral-600">/</span> {formatTime(duration)}
            </span>
          )}
        </div>

        {/* Center: Artwork + Track Metadata + Quick Actions */}
        <div className="flex items-center justify-center min-w-0">
          <div className="flex items-center gap-3 min-w-0 max-w-lg w-full justify-center">
            <div className="relative w-11 h-11 rounded-[4px] overflow-hidden shrink-0 bg-neutral-900 shadow-md">
              <img
                src={currentTrack.thumbnail}
                alt={currentTrack.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="min-w-0 flex-1 max-w-[300px]">
              <div className="text-[14px] font-semibold text-white truncate leading-snug">
                {currentTrack.title}
              </div>
              <div className="text-[13px] text-neutral-400 truncate flex items-center gap-1.5 leading-snug">
                {onOpenArtist ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenArtist(currentTrack.artist);
                    }}
                    className="hover:text-white hover:underline cursor-pointer truncate text-left"
                    title={`${currentTrack.artist}のアーティストページを見る`}
                  >
                    {currentTrack.artist}
                  </button>
                ) : (
                  <span className="truncate">{currentTrack.artist}</span>
                )}
                {currentTrack.album && !currentTrack.album.includes('YouTube') && (
                  <>
                    <span className="text-neutral-600 shrink-0">•</span>
                    <span className="text-neutral-400 truncate">{currentTrack.album}</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
              {onToggleLike && (
                <button
                  onClick={onToggleLike}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                    isLiked ? 'text-white' : 'text-neutral-400 hover:text-white hover:bg-white/10'
                  }`}
                  title={isLiked ? '高評価を取り消す' : '高く評価'}
                >
                  <Heart className={`w-[18px] h-[18px] ${isLiked ? 'fill-[#ff0033] text-[#ff0033]' : ''}`} />
                </button>
              )}

              {onOpenAddToPlaylist && (
                <button
                  onClick={() => onOpenAddToPlaylist(currentTrack)}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  title="プレイリストに保存"
                  aria-label="プレイリストに追加"
                >
                  <ListPlus className="w-[18px] h-[18px]" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Volume, Repeat, Shuffle & Expand */}
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          {onVolumeChange && onToggleMute && (
            <div className="hidden lg:flex items-center gap-2 mr-1 group/vol">
              <button
                onClick={onToggleMute}
                className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                title={isMuted ? 'ミュート解除' : 'ミュート'}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-[18px] h-[18px]" />
                ) : (
                  <Volume2 className="w-[18px] h-[18px]" />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="100"
                value={isMuted ? 0 : volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                className="w-20 ytm-range"
                aria-label="音量"
              />
            </div>
          )}

          {onToggleRepeat && (
            <button
              onClick={onToggleRepeat}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors relative cursor-pointer ${
                repeatMode !== 'off' ? 'text-white' : 'text-neutral-500 hover:text-neutral-200 hover:bg-white/10'
              }`}
              title={
                repeatMode === 'one'
                  ? '1曲リピート'
                  : repeatMode === 'all'
                  ? '全曲リピート'
                  : 'リピートOFF'
              }
            >
              {repeatMode === 'one' ? <Repeat1 className="w-[18px] h-[18px]" /> : <Repeat className="w-[18px] h-[18px]" />}
              {repeatMode !== 'off' && (
                <span className="w-1 h-1 rounded-full bg-white absolute bottom-1.5" />
              )}
            </button>
          )}

          {onToggleShuffle && (
            <button
              onClick={onToggleShuffle}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors relative cursor-pointer ${
                shuffleMode !== 'off' ? 'text-white' : 'text-neutral-500 hover:text-neutral-200 hover:bg-white/10'
              }`}
              title={
                shuffleMode === 'human'
                  ? '人間的シャッフル ON'
                  : shuffleMode === 'standard'
                  ? '通常シャッフル ON'
                  : 'シャッフル OFF'
              }
            >
              <Shuffle className="w-[18px] h-[18px]" />
              {shuffleMode !== 'off' && (
                <span className="w-1 h-1 rounded-full bg-white absolute bottom-1.5" />
              )}
            </button>
          )}

          <button
            onClick={onClickBar}
            className="w-9 h-9 rounded-full flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer ml-0.5"
            title="プレイヤーを拡大"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
