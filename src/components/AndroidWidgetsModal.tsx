import React, { useState } from 'react';
import { Play, Pause, SkipForward, SkipBack, X, Moon, Brain, Flame, Car, Smartphone, PlusCircle, Bell, EyeOff, Eye, Music2 } from 'lucide-react';
import { Track, MoodId } from '../types/music';
import { AnimatedPlayPauseIcon } from './AnimatedPlayPauseIcon';

interface AndroidWidgetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTrack: Track | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onQuickMoodPlay: (moodId: MoodId) => void;
  onSelectTrack: (track: Track) => void;
  recentTracks: Track[];
  hideWidgetThumbnail?: boolean;
  onToggleHideWidgetThumbnail?: () => void;
}

export const AndroidWidgetsModal: React.FC<AndroidWidgetsModalProps> = ({
  isOpen,
  onClose,
  currentTrack,
  isPlaying,
  onTogglePlay,
  onNext,
  onPrevious,
  onQuickMoodPlay,
  onSelectTrack,
  recentTracks,
  hideWidgetThumbnail = false,
  onToggleHideWidgetThumbnail,
}) => {
  const [pinStatus, setPinStatus] = useState<string | null>(null);

  if (!isOpen) return null;

  const isNativeAndroid = typeof window !== 'undefined' && typeof (window as any).ResonaNative?.pinHomeWidget === 'function';

  const handlePinWidget = () => {
    if (isNativeAndroid) {
      try {
        const ok = (window as any).ResonaNative.pinHomeWidget();
        setPinStatus(ok ? 'ホーム画面へのウィジェット追加ダイアログを表示しました' : 'ホーム画面を長押し →「ウィジェット」→「Resona Music」から追加できます');
      } catch {
        setPinStatus('ホーム画面を長押し →「ウィジェット」→「Resona Music」から追加できます');
      }
    } else {
      setPinStatus('Androidアプリ版(APK)をインストール後、ホーム画面長押しまたはこのボタンから追加できます');
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-[#181818] border border-white/[0.1] rounded-2xl p-5 sm:p-6 shadow-2xl text-white max-h-[90vh] overflow-y-auto no-scrollbar animate-scale-up"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-white/10 text-white flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                Android ホーム画面ウィジェット
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-neutral-200">
                  Material You
                </span>
              </h2>
              <p className="text-xs text-neutral-400">ホーム画面からワンタップで操作できるウィジェット群</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 text-neutral-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Native Android Media Control & Pin Widget Banner */}
        <div className="mt-4 p-4 rounded-2xl bg-[#212121] border border-white/[0.1] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-[#ff0033]/15 text-[#ff0033] flex items-center justify-center shrink-0 mt-0.5">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">アプリを閉じても通知・ロック画面＆ホーム画面から操作可能</div>
                <p className="text-xs text-neutral-400 mt-0.5 leading-relaxed">
                  曲を再生したままアプリを閉じると、Androidの通知パネル・ロック画面にメディア操作ウィジェットが自動表示されます（再生/一時停止・曲送り・曲戻し・シーク対応）。
                </p>
              </div>
            </div>
            <button
              onClick={handlePinWidget}
              className="px-4 py-2 rounded-full bg-white hover:bg-neutral-200 text-black text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              ホーム画面に追加
            </button>
          </div>
          {pinStatus && (
            <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2">
              {pinStatus}
            </div>
          )}

          {/* Thumbnail Privacy Toggle */}
          {onToggleHideWidgetThumbnail && (
            <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-white/[0.08] text-white flex items-center justify-center shrink-0 mt-0.5">
                  {hideWidgetThumbnail ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-semibold text-white">
                    ウィジェットのサムネイルを隠す
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    {hideWidgetThumbnail
                      ? '非表示中: ホーム・通知・ロック画面のウィジェットではYouTubeサムネを隠し、Resonaアイコンを表示します'
                      : '表示中: 現在再生中のYouTubeのサムネイルをウィジェットに表示します'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleHideWidgetThumbnail}
                className={`w-11 h-6 rounded-full transition-colors relative p-0.5 shrink-0 cursor-pointer ${
                  hideWidgetThumbnail ? 'bg-[#ff0033]' : 'bg-neutral-700'
                }`}
                aria-label="ウィジェットのサムネイルを隠す"
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    hideWidgetThumbnail ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          )}
        </div>

        {/* Widgets Showcase */}
        <div className="mt-5 space-y-6">
          {/* Widget 1: Turntable 3x3 */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-neutral-200">1. ターンテーブル・ウィジェット (3×3)</span>
              <span className="text-[11px] text-neutral-500">Android 14+ 動的カラー対応</span>
            </div>
            <div className="p-4 rounded-2xl bg-[#212121] border border-white/[0.08] flex flex-col sm:flex-row items-center gap-5">
              <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                <div
                  className={`w-28 h-28 rounded-full bg-neutral-950 border-4 border-neutral-800 shadow-2xl flex items-center justify-center ${
                    isPlaying ? 'animate-spin-slow' : 'animate-spin-paused'
                  }`}
                  style={{
                    backgroundImage:
                      'radial-gradient(circle, #262626 2px, transparent 3px), repeating-radial-gradient(circle, #141414 0, #141414 4px, #242424 5px, #141414 6px)',
                  }}
                >
                  {hideWidgetThumbnail || !currentTrack?.thumbnail ? (
                    <div className="w-12 h-12 rounded-full bg-[#121212] border-2 border-white/20 flex items-center justify-center text-white">
                      <Music2 className="w-5 h-5 text-[#ff0033]" />
                    </div>
                  ) : (
                    <img
                      src={currentTrack.thumbnail}
                      alt="Album Center"
                      className="w-12 h-12 rounded-full object-cover border-2 border-white/20"
                    />
                  )}
                  <div className="absolute w-3 h-3 rounded-full bg-black border border-white/30" />
                </div>
              </div>

              <div className="flex-1 min-w-0 text-center sm:text-left">
                <div className="text-[11px] text-neutral-400 font-semibold uppercase tracking-wider">再生中</div>
                <h4 className="text-sm font-bold text-white truncate mt-0.5">
                  {currentTrack ? currentTrack.title : '曲を選択してください'}
                </h4>
                <p className="text-xs text-neutral-400 truncate mt-0.5">
                  {currentTrack ? currentTrack.artist : 'Resona Music'}
                </p>

                <div className="flex items-center justify-center sm:justify-start gap-2.5 mt-3">
                  <button
                    onClick={onPrevious}
                    className="w-9 h-9 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-white flex items-center justify-center active:scale-90 transition-[transform,colors] duration-150 cursor-pointer"
                  >
                    <SkipBack className="w-4 h-4 fill-current" />
                  </button>
                  <button
                    onClick={onTogglePlay}
                    className="w-11 h-11 rounded-full bg-white hover:bg-neutral-200 text-black flex items-center justify-center active:scale-90 transition-transform duration-150 cursor-pointer"
                  >
                    <AnimatedPlayPauseIcon isPlaying={isPlaying} className="w-5 h-5" />
                  </button>
                  <button
                    onClick={onNext}
                    className="w-9 h-9 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-white flex items-center justify-center active:scale-90 transition-[transform,colors] duration-150 cursor-pointer"
                  >
                    <SkipForward className="w-4 h-4 fill-current" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Widget 2: Quick Mood 4x1 */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-neutral-200">2. クイック・ムードランチャー (4×1)</span>
              <span className="text-[11px] text-neutral-500">ワンタップ再生</span>
            </div>
            <div className="p-3 rounded-2xl bg-[#212121] border border-white/[0.08]">
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: 'focus' as const, label: '集中', icon: <Brain className="w-4 h-4" /> },
                  { id: 'chill' as const, label: 'チル', icon: <Moon className="w-4 h-4" /> },
                  { id: 'motivate' as const, label: 'エナジー', icon: <Flame className="w-4 h-4" /> },
                  { id: 'drive' as const, label: 'ドライブ', icon: <Car className="w-4 h-4" /> },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      onQuickMoodPlay(item.id);
                      onClose();
                    }}
                    className="py-2.5 px-1 rounded-xl bg-white/[0.06] hover:bg-white hover:text-black text-white flex flex-col items-center gap-1 transition-colors cursor-pointer"
                  >
                    {item.icon}
                    <span className="text-[11px] font-semibold">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Widget 3: Pill Controller */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-neutral-200">3. ピル型ミニコントローラー (4×1)</span>
              <span className="text-[11px] text-neutral-500">YouTube Music スタイル</span>
            </div>
            <div className="p-2.5 rounded-full bg-[#212121] border border-white/[0.08] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0 pl-1">
                {hideWidgetThumbnail || !currentTrack?.thumbnail ? (
                  <div className="w-10 h-10 rounded-full bg-[#121212] border border-white/15 flex items-center justify-center shrink-0">
                    <Music2 className="w-4 h-4 text-[#ff0033]" />
                  </div>
                ) : (
                  <img
                    src={currentTrack.thumbnail}
                    alt="Track"
                    className="w-10 h-10 rounded-full object-cover shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate max-w-[160px] sm:max-w-[220px]">
                    {currentTrack ? currentTrack.title : 'Resona Music'}
                  </div>
                  <div className="text-[11px] text-neutral-400 truncate">
                    {currentTrack ? currentTrack.artist : '未再生'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 pr-1 shrink-0">
                <button
                  onClick={onPrevious}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-300 hover:text-white active:scale-90 transition-[transform,colors] duration-150 cursor-pointer"
                >
                  <SkipBack className="w-3.5 h-3.5 fill-current" />
                </button>
                <button
                  onClick={onTogglePlay}
                  className="w-9 h-9 rounded-full bg-white hover:bg-neutral-200 text-black flex items-center justify-center active:scale-90 transition-transform duration-150 cursor-pointer"
                >
                  <AnimatedPlayPauseIcon isPlaying={isPlaying} className="w-4 h-4" />
                </button>
                <button
                  onClick={onNext}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-300 hover:text-white active:scale-90 transition-[transform,colors] duration-150 cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5 fill-current" />
                </button>
              </div>
            </div>
          </div>

          {/* Widget 4: Recent Tracks Grid */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-neutral-200">4. 最近聴いた曲グリッド (2×2)</span>
              <span className="text-[11px] text-neutral-500">タップで即再生</span>
            </div>
            <div className="p-3 rounded-2xl bg-[#212121] border border-white/[0.08]">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {recentTracks.slice(0, 4).map((track) => (
                  <div
                    key={track.id}
                    onClick={() => {
                      onSelectTrack(track);
                      onClose();
                    }}
                    className="p-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] transition-colors cursor-pointer flex items-center gap-2 group"
                  >
                    <img
                      src={track.thumbnail}
                      alt={track.title}
                      className="w-8 h-8 rounded-[4px] object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-white truncate">{track.title}</div>
                      <div className="text-[10px] text-neutral-400 truncate">{track.artist}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-5 pt-4 border-t border-white/[0.08] text-center">
          <p className="text-xs text-neutral-400">
            Androidアプリ版では Jetpack Glance API によりホーム画面へウィジェットとして配置できます。
          </p>
        </div>
      </div>
    </div>
  );
};
