import React, { useState } from 'react';
import {
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Search,
  BookOpen,
  Music2,
  Layers,
  Trash2,
  Sliders,
  ArrowUpDown,
} from 'lucide-react';
import { Track } from '../types/music';
import { NovelWork, NovelChapterContent } from '../types/novel';
import { searchYouTube } from '../utils/youtubeSearch';
import { useSubPlaybackClock, useSub2PlaybackClock } from '../utils/playbackClock';
import { AnimatedPlayPauseIcon } from './AnimatedPlayPauseIcon';

interface DualMixerModalProps {
  isOpen: boolean;
  onClose: () => void;
  // Deck A (Main Music)
  mainTrack: Track | null;
  isMainPlaying: boolean;
  mainVolume: number;
  isMainMuted: boolean;
  onToggleMainPlay: () => void;
  onMainVolumeChange: (v: number) => void;
  onToggleMainMute: () => void;
  // Deck B (Sub Music for Song + Song simultaneous playback)
  subTrack: Track | null;
  isSubPlaying: boolean;
  subVolume: number;
  isSubMuted: boolean;
  onSelectSubTrack: (track: Track) => void;
  onClearSubTrack: () => void;
  onSwapMainAndSub: () => void;
  onToggleSubPlay: () => void;
  onSubVolumeChange: (v: number) => void;
  onToggleSubMute: () => void;
  // Deck C (3rd Music for up to 3-Song simultaneous playback)
  subTrack2: Track | null;
  isSubPlaying2: boolean;
  subVolume2: number;
  isSubMuted2: boolean;
  onSelectSubTrack2: (track: Track) => void;
  onClearSubTrack2: () => void;
  onSwapMainAndSub2: () => void;
  onToggleSubPlay2: () => void;
  onSubVolumeChange2: (v: number) => void;
  onToggleSubMute2: () => void;
  // Deck D (Novel Narration for Song + Novel simultaneous playback)
  activeNovel: NovelWork | null;
  activeChapter: NovelChapterContent | null;
  isNovelSpeaking: boolean;
  novelRate: number;
  novelVolume: number;
  isNovelMuted: boolean;
  onToggleNovelSpeak: () => void;
  onNovelRateChange: (rate: number) => void;
  onNovelVolumeChange: (v: number) => void;
  onToggleNovelMute: () => void;
  onOpenNovelTab: () => void;
  // Library tracks quick pick
  availableTracks: Track[];
}

export const DualMixerModal: React.FC<DualMixerModalProps> = ({
  isOpen,
  onClose,
  mainTrack,
  isMainPlaying,
  mainVolume,
  isMainMuted,
  onToggleMainPlay,
  onMainVolumeChange,
  onToggleMainMute,
  subTrack,
  isSubPlaying,
  subVolume,
  isSubMuted,
  onSelectSubTrack,
  onClearSubTrack,
  onSwapMainAndSub,
  onToggleSubPlay,
  onSubVolumeChange,
  onToggleSubMute,
  subTrack2,
  isSubPlaying2,
  subVolume2,
  isSubMuted2,
  onSelectSubTrack2,
  onClearSubTrack2,
  onSwapMainAndSub2,
  onToggleSubPlay2,
  onSubVolumeChange2,
  onToggleSubMute2,
  activeNovel,
  activeChapter,
  isNovelSpeaking,
  novelRate,
  novelVolume,
  isNovelMuted,
  onToggleNovelSpeak,
  onNovelRateChange,
  onNovelVolumeChange,
  onToggleNovelMute,
  onOpenNovelTab,
  availableTracks,
}) => {
  const [subQuery, setSubQuery] = useState('');
  const [subResults, setSubResults] = useState<Track[]>([]);
  const [isSearchingSub, setIsSearchingSub] = useState(false);
  const subClock = useSubPlaybackClock();
  const sub2Clock = useSub2PlaybackClock();

  if (!isOpen) return null;

  const handleSearchSub = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = subQuery.trim();
    if (!q || isSearchingSub) return;
    setIsSearchingSub(true);
    try {
      const res = await searchYouTube(q);
      setSubResults(res.slice(0, 10));
    } finally {
      setIsSearchingSub(false);
    }
  };

  const quickSubSearch = async (kw: string) => {
    setSubQuery(kw);
    setIsSearchingSub(true);
    try {
      const res = await searchYouTube(kw);
      setSubResults(res.slice(0, 10));
    } finally {
      setIsSearchingSub(false);
    }
  };

  const formatSecs = (s: number) => {
    const safe = Number.isFinite(s) && s >= 0 ? s : 0;
    const m = Math.floor(safe / 60);
    const sec = Math.floor(safe % 60);
    return `${m}:${sec < 10 ? '0' : ''}${sec}`;
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-[#181818] border border-white/[0.1] rounded-2xl p-5 sm:p-6 shadow-2xl text-white max-h-[92vh] overflow-y-auto no-scrollbar animate-scale-up"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#ff0033]/15 text-[#ff0033] flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                同時再生ミキサー（最大3曲 / 曲×朗読）
              </h2>
              <p className="text-xs text-neutral-400">
                最大3曲や小説の朗読を同時に再生して音量を自在にミックス
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 text-neutral-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Volume Balance Presets */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-neutral-400 flex items-center gap-1 mr-1">
            <Sliders className="w-3.5 h-3.5" />
            ミックスプリセット:
          </span>
          <button
            onClick={() => {
              onMainVolumeChange(30);
              onSubVolumeChange(55);
              onSubVolumeChange2(55);
            }}
            className="px-3 py-1 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-xs font-medium text-white cursor-pointer"
          >
            朗読・BGM控えめ (A 30%)
          </button>
          <button
            onClick={() => {
              onMainVolumeChange(60);
              onSubVolumeChange(60);
              onSubVolumeChange2(60);
            }}
            className="px-3 py-1 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-xs font-medium text-white cursor-pointer"
          >
            3曲均等 (60%×3)
          </button>
          <button
            onClick={() => {
              onMainVolumeChange(85);
              onSubVolumeChange(35);
              onSubVolumeChange2(35);
            }}
            className="px-3 py-1 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-xs font-medium text-white cursor-pointer"
          >
            曲Aメイン + 環境音B/C
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {/* DECK A: Main Music */}
          <div className="p-4 rounded-xl bg-[#212121] border border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                <Music2 className="w-3.5 h-3.5 text-[#ff0033]" />
                チャンネル 1 — メイン曲 (Deck A)
              </span>
              {isMainPlaying && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold">
                  再生中
                </span>
              )}
            </div>

            {mainTrack ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <img
                    src={mainTrack.thumbnail}
                    alt={mainTrack.title}
                    className="w-11 h-11 rounded-[4px] object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{mainTrack.title}</div>
                    <div className="text-xs text-neutral-400 truncate">{mainTrack.artist}</div>
                  </div>
                </div>
                <button
                  onClick={onToggleMainPlay}
                  className="w-10 h-10 rounded-full bg-white hover:bg-neutral-200 text-black flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <AnimatedPlayPauseIcon isPlaying={isMainPlaying} className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="text-xs text-neutral-400 py-1">メインの曲が選択されていません（検索から再生できます）</div>
            )}

            <div className="flex items-center gap-3 pt-1">
              <button
                onClick={onToggleMainMute}
                className="text-neutral-300 hover:text-white cursor-pointer"
              >
                {isMainMuted || mainVolume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min="0"
                max="100"
                value={isMainMuted ? 0 : mainVolume}
                onChange={(e) => onMainVolumeChange(Number(e.target.value))}
                className="flex-1 ytm-range"
              />
              <span className="text-xs text-neutral-300 tabular-nums w-9 text-right">
                {isMainMuted ? 0 : mainVolume}%
              </span>
            </div>
          </div>

          {/* Swap Main (Deck A) <-> Sub (Deck B) Control */}
          {(mainTrack || subTrack) && (
            <div className="flex justify-center -my-1.5 relative z-10">
              <button
                onClick={onSwapMainAndSub}
                className="px-4 py-1.5 rounded-full bg-[#2a2a2a] hover:bg-[#383838] active:scale-95 border border-white/15 shadow-lg text-xs font-semibold text-white flex items-center gap-2 transition-all cursor-pointer"
                title="メイン曲(Deck A)と同時再生トラック(Deck B)を入れ替え"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {mainTrack && subTrack
                    ? 'メインとサブを入れ替え'
                    : subTrack
                      ? 'Deck B をメイン曲にする'
                      : 'メイン曲を Deck B へ移動'}
                </span>
              </button>
            </div>
          )}

          {/* DECK B: Secondary Music (Simultaneous Track) */}
          <div className="p-4 rounded-xl bg-[#212121] border border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                <Music2 className="w-3.5 h-3.5 text-sky-400" />
                チャンネル 2 — 同時再生トラック (Deck B)
              </span>
              <div className="flex items-center gap-2">
                {isSubPlaying && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 font-semibold">
                    同時再生中 {formatSecs(subClock.currentTime)}
                  </span>
                )}
                {subTrack && (
                  <>
                    <button
                      onClick={onSwapMainAndSub}
                      className="text-neutral-300 hover:text-amber-300 cursor-pointer"
                      title="メインと入れ替え"
                      aria-label="メインと入れ替え"
                    >
                      <ArrowUpDown className="w-4 h-4" />
                    </button>
                    <button
                      onClick={onClearSubTrack}
                      className="text-neutral-400 hover:text-red-400 cursor-pointer"
                      title="Deck Bを解除"
                      aria-label="Deck Bを解除"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {subTrack ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <img
                      src={subTrack.thumbnail}
                      alt={subTrack.title}
                      className="w-11 h-11 rounded-[4px] object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">{subTrack.title}</div>
                      <div className="text-xs text-neutral-400 truncate">{subTrack.artist}</div>
                    </div>
                  </div>
                  <button
                    onClick={onToggleSubPlay}
                    className="w-10 h-10 rounded-full bg-white hover:bg-neutral-200 text-black flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <AnimatedPlayPauseIcon isPlaying={isSubPlaying} className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    onClick={onToggleSubMute}
                    className="text-neutral-300 hover:text-white cursor-pointer"
                  >
                    {isSubMuted || subVolume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={isSubMuted ? 0 : subVolume}
                    onChange={(e) => onSubVolumeChange(Number(e.target.value))}
                    className="flex-1 ytm-range"
                  />
                  <span className="text-xs text-neutral-300 tabular-nums w-9 text-right">
                    {isSubMuted ? 0 : subVolume}%
                  </span>
                </div>
              </>
            ) : (
              <div className="text-xs text-neutral-400">
                下の検索から2曲目（BGM・環境音・別の曲）を選んでDeck Aと同時に再生できます
              </div>
            )}
          </div>

          {/* DECK C: 3rd Simultaneous Music Track */}
          <div className="p-4 rounded-xl bg-[#212121] border border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                <Music2 className="w-3.5 h-3.5 text-purple-400" />
                チャンネル 3 — 同時再生トラック (Deck C)
              </span>
              <div className="flex items-center gap-2">
                {isSubPlaying2 && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-semibold">
                    同時再生中 {formatSecs(sub2Clock.currentTime)}
                  </span>
                )}
                {subTrack2 && (
                  <>
                    <button
                      onClick={onSwapMainAndSub2}
                      className="text-neutral-300 hover:text-amber-300 cursor-pointer"
                      title="メインと入れ替え"
                      aria-label="Deck Cをメインと入れ替え"
                    >
                      <ArrowUpDown className="w-4 h-4" />
                    </button>
                    <button
                      onClick={onClearSubTrack2}
                      className="text-neutral-400 hover:text-red-400 cursor-pointer"
                      title="Deck Cを解除"
                      aria-label="Deck Cを解除"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {subTrack2 ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <img
                      src={subTrack2.thumbnail}
                      alt={subTrack2.title}
                      className="w-11 h-11 rounded-[4px] object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">{subTrack2.title}</div>
                      <div className="text-xs text-neutral-400 truncate">{subTrack2.artist}</div>
                    </div>
                  </div>
                  <button
                    onClick={onToggleSubPlay2}
                    className="w-10 h-10 rounded-full bg-white hover:bg-neutral-200 text-black flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <AnimatedPlayPauseIcon isPlaying={isSubPlaying2} className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    onClick={onToggleSubMute2}
                    className="text-neutral-300 hover:text-white cursor-pointer"
                  >
                    {isSubMuted2 || subVolume2 === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={isSubMuted2 ? 0 : subVolume2}
                    onChange={(e) => onSubVolumeChange2(Number(e.target.value))}
                    className="flex-1 ytm-range"
                  />
                  <span className="text-xs text-neutral-300 tabular-nums w-9 text-right">
                    {isSubMuted2 ? 0 : subVolume2}%
                  </span>
                </div>
              </>
            ) : (
              <div className="text-xs text-neutral-400">
                下の検索から3曲目を選ぶとDeck A・Bと同時に3曲ミックスできます
              </div>
            )}
          </div>

          {/* Shared Picker / Search for Deck B & Deck C */}
          <div className="p-4 rounded-xl bg-[#1c1c1c] border border-white/[0.08] space-y-2.5">
            <div className="text-[11px] font-bold text-neutral-300 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-amber-400" />
              Deck B / Deck C に曲・環境音を追加
            </div>
            <form onSubmit={handleSearchSub} className="relative">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={subQuery}
                onChange={(e) => setSubQuery(e.target.value)}
                placeholder="曲や環境音を検索（例: 雨音、焚き火、Lo-Fi）..."
                className="w-full pl-9 pr-20 py-2 rounded-lg bg-black/40 border border-white/[0.1] text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-white/30"
              />
              <button
                type="submit"
                disabled={isSearchingSub || !subQuery.trim()}
                className="absolute right-1.5 top-1.5 px-3 py-1 rounded-md bg-white text-black text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                {isSearchingSub ? '検索中' : '検索'}
              </button>
            </form>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {['雨の音 環境音', '焚き火 作業用', 'カフェ 雑音', 'Lo-Fi ピアノ BGM'].map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => quickSubSearch(kw)}
                  className="px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-white/[0.14] text-[11px] text-neutral-200 whitespace-nowrap cursor-pointer"
                >
                  {kw}
                </button>
              ))}
            </div>

            {(subResults.length > 0 || availableTracks.length > 0) && (
              <div className="max-h-48 overflow-y-auto no-scrollbar divide-y divide-white/[0.06] pt-1">
                {(subResults.length > 0 ? subResults : availableTracks.slice(0, 6)).map((t) => (
                  <div
                    key={`subpick-${t.id}`}
                    className="py-2 px-2 rounded-lg hover:bg-white/[0.06] flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <img src={t.thumbnail} alt="" className="w-9 h-9 rounded-[4px] object-cover shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-white truncate">{t.title}</div>
                        <div className="text-[11px] text-neutral-400 truncate">{t.artist}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSelectSubTrack(t)}
                        className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 border border-sky-400/30 cursor-pointer"
                      >
                        Bへ
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectSubTrack2(t)}
                        className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-purple-500/20 hover:bg-purple-500/35 text-purple-200 border border-purple-400/30 cursor-pointer"
                      >
                        Cへ
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* DECK D: Novel Audiobook Narration */}
          <div className="p-4 rounded-xl bg-[#212121] border border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                チャンネル 4 — 小説朗読 (なろう / カクヨム / 他)
              </span>
              {isNovelSpeaking && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-semibold">
                  朗読中 ({novelRate.toFixed(1)}x)
                </span>
              )}
            </div>

            {activeNovel ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-white truncate">{activeNovel.title}</div>
                    <div className="text-xs text-neutral-400 truncate mt-0.5">
                      {activeChapter?.title || '朗読準備完了'} • {activeNovel.author}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={novelRate}
                      onChange={(e) => onNovelRateChange(Number(e.target.value))}
                      className="bg-black/40 border border-white/15 rounded-full px-2.5 py-1 text-xs text-white focus:outline-none"
                    >
                      {[0.8, 1.0, 1.2, 1.4, 1.6, 1.8, 2.0].map((r) => (
                        <option key={r} value={r} className="bg-[#181818]">
                          {r.toFixed(1)}x
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={onToggleNovelSpeak}
                      className="w-10 h-10 rounded-full bg-white hover:bg-neutral-200 text-black flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <AnimatedPlayPauseIcon isPlaying={isNovelSpeaking} className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={onToggleNovelMute}
                    className="w-7 h-7 rounded-full hover:bg-white/10 flex items-center justify-center text-neutral-300 cursor-pointer shrink-0"
                    title={isNovelMuted ? 'ミュート解除' : 'ミュート'}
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
                  <span className="text-[11px] text-neutral-400 tabular-nums w-8 text-right">
                    {isNovelMuted ? '0%' : `${novelVolume}%`}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs text-neutral-400">
                  「朗読」タブで小説を開くと、曲を聴きながら同時に朗読できます
                </div>
                <button
                  onClick={() => {
                    onClose();
                    onOpenNovelTab();
                  }}
                  className="px-4 py-1.5 rounded-full bg-white text-black text-xs font-bold shrink-0 cursor-pointer"
                >
                  朗読を開く
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
