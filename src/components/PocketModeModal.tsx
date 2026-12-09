import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Lock,
  Unlock,
  Volume2,
  VolumeX,
  X,
  Sparkles,
} from 'lucide-react';
import { Track } from '../types/music';
import { requestWakeLock, releaseWakeLock } from '../utils/backgroundAudioKeepAlive';
import { useMainPlaybackClock } from '../utils/playbackClock';
import { AnimatedPlayPauseIcon } from './AnimatedPlayPauseIcon';

interface PocketModeModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime?: number;
  duration?: number;
  volume: number;
  isMuted: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onToggleMute: () => void;
}

export const PocketModeModal: React.FC<PocketModeModalProps> = ({
  isOpen,
  onClose,
  currentTrack,
  isPlaying,
  currentTime: propCurrentTime,
  duration: propDuration,
  volume,
  isMuted,
  onTogglePlay,
  onNext,
  onPrevious,
  onToggleMute,
}) => {
  const clock = useMainPlaybackClock();
  const currentTime = propCurrentTime ?? clock.currentTime;
  const duration = propDuration ?? (clock.duration || currentTrack?.duration || 0);
  const [isLocked, setIsLocked] = useState(true);
  const [unlockProgress, setUnlockProgress] = useState(0);
  const [currentTimeStr, setCurrentTimeStr] = useState('');

  // Request WakeLock to prevent the device from entering deep sleep
  useEffect(() => {
    if (isOpen) {
      requestWakeLock();
      setIsLocked(true);
      setUnlockProgress(0);
    } else {
      releaseWakeLock();
    }
    return () => {
      releaseWakeLock();
    };
  }, [isOpen]);

  // Update digital clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const h = String(now.getHours()).padStart(2, '0');
      const m = String(now.getMinutes()).padStart(2, '0');
      setCurrentTimeStr(`${h}:${m}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!isOpen || !currentTrack) return null;

  const formatSecs = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black text-neutral-400 select-none flex flex-col justify-between p-6 overflow-hidden cursor-default"
      style={{ backgroundColor: '#000000' }}
    >
      {/* Top Status Bar: Ultra dim clock & Exit button */}
      <div className="flex items-center justify-between text-xs text-neutral-600">
        <div className="font-mono text-sm tracking-widest text-neutral-500">
          {currentTimeStr}
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-neutral-600">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/80 animate-pulse" />
          <span>OLED 画面消灯ポケット再生中</span>
        </div>
        <button
          onClick={onClose}
          className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-600 hover:text-neutral-300 transition-colors"
          title="ポケットモードを終了"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Center Display: Minimal track metadata */}
      <div className="flex flex-col items-center justify-center text-center my-auto space-y-4 max-w-sm mx-auto w-full">
        {/* Subtle glowing ring indicator */}
        <div className="relative w-28 h-28 rounded-full flex items-center justify-center border border-neutral-900 bg-neutral-950/40">
          <img
            src={currentTrack.thumbnail}
            alt=""
            className="w-20 h-20 rounded-full object-cover opacity-20 filter grayscale"
          />
          <div className="absolute inset-0 rounded-full border border-rose-500/20" />
        </div>

        <div className="space-y-1 w-full px-4">
          <h2 className="text-sm font-semibold text-neutral-300 truncate">
            {currentTrack.title}
          </h2>
          <p className="text-xs text-neutral-600 truncate">{currentTrack.artist}</p>
        </div>

        {/* Minimal Progress Bar */}
        <div className="w-full px-6">
          <div className="w-full h-1 bg-neutral-900 rounded-full overflow-hidden">
            <div
              className="h-full bg-rose-500/60 rounded-full"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-neutral-700 mt-1">
            <span>{formatSecs(currentTime)}</span>
            <span>{formatSecs(duration)}</span>
          </div>
        </div>

        {/* Direct Playback Controls (Active only when unlocked or tap-friendly) */}
        {!isLocked && (
          <div className="flex items-center gap-6 mt-4 animate-fade-in">
            <button
              onClick={onPrevious}
              className="w-10 h-10 rounded-full flex items-center justify-center text-neutral-500 hover:text-neutral-200 active:scale-90 transition-[transform,colors] duration-150"
            >
              <SkipBack className="w-5 h-5 fill-current" />
            </button>
            <button
              onClick={onTogglePlay}
              className="w-14 h-14 rounded-full bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 flex items-center justify-center active:scale-90 transition-transform duration-150"
            >
              <AnimatedPlayPauseIcon isPlaying={isPlaying} className="w-6 h-6" />
            </button>
            <button
              onClick={onNext}
              className="w-10 h-10 rounded-full flex items-center justify-center text-neutral-500 hover:text-neutral-200 active:scale-90 transition-[transform,colors] duration-150"
            >
              <SkipForward className="w-5 h-5 fill-current" />
            </button>
          </div>
        )}
      </div>

      {/* Bottom Area: Pocket Anti-Touch Lock & Slide-to-Unlock Slider */}
      <div className="flex flex-col items-center space-y-3 max-w-xs mx-auto w-full">
        {isLocked ? (
          <div className="w-full space-y-2 text-center">
            <button
              onClick={() => setIsLocked(false)}
              className="w-full py-3 px-4 rounded-2xl bg-neutral-950 border border-neutral-900 text-neutral-500 hover:text-neutral-300 flex items-center justify-center gap-2 text-xs transition-colors"
            >
              <Lock className="w-3.5 h-3.5 text-rose-500/70" />
              <span>タップしてコントロールを表示</span>
            </button>
            <p className="text-[10px] text-neutral-700 leading-relaxed">
              誤操作防止ロック中。有機EL省電力（黒画面）でポケット内連続再生が継続されます。
            </p>
          </div>
        ) : (
          <div className="w-full flex items-center justify-between gap-3">
            <button
              onClick={() => setIsLocked(true)}
              className="flex-1 py-2.5 px-3 rounded-xl bg-neutral-900 border border-neutral-800 text-neutral-400 text-xs flex items-center justify-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>誤タップ防止ロック</span>
            </button>
            <button
              onClick={onClose}
              className="py-2.5 px-4 rounded-xl bg-rose-600/20 border border-rose-500/30 text-rose-300 text-xs font-semibold hover:bg-rose-600/30 transition-colors"
            >
              通常画面へ
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
