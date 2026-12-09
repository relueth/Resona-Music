import React, { useState } from 'react';
import { Sparkles, Brain, Play, Flame, Moon, Car, CloudMoon, HeartHandshake, X, ChevronRight, RotateCcw, ListPlus } from 'lucide-react';
import { Track, MoodId } from '../types/music';
import { MOOD_DEFINITIONS, recommendTracksByMood, getMoodLearningRecords } from '../utils/moodEngine';

interface FeelingRecommendModalProps {
  isOpen: boolean;
  onClose: () => void;
  tracks: Track[];
  onPlayRecommendedQueue: (tracks: Track[], activeMood: MoodId) => void;
  onSelectTrack: (track: Track, moodId: MoodId) => void;
  onOpenAddToPlaylist?: (track: Track) => void;
}

export const FeelingRecommendModal: React.FC<FeelingRecommendModalProps> = ({
  isOpen,
  onClose,
  tracks,
  onPlayRecommendedQueue,
  onSelectTrack,
  onOpenAddToPlaylist,
}) => {
  const [activeTab, setActiveTab] = useState<'checkin' | 'learning'>('checkin');
  const [selectedMood, setSelectedMood] = useState<MoodId>('chill');
  const [energyLevel, setEnergyLevel] = useState<'low' | 'mid' | 'high'>('mid');
  const [soundVibe, setSoundVibe] = useState<'vocal' | 'beat' | 'acoustic'>('vocal');
  const [step, setStep] = useState<'questions' | 'results'>('questions');

  if (!isOpen) return null;

  const moodIcons: Record<string, React.ReactNode> = {
    chill: <Moon className="w-4 h-4" />,
    focus: <Brain className="w-4 h-4" />,
    motivate: <Flame className="w-4 h-4" />,
    emotional: <HeartHandshake className="w-4 h-4" />,
    drive: <Car className="w-4 h-4" />,
    sleep: <CloudMoon className="w-4 h-4" />,
    party: <Sparkles className="w-4 h-4" />,
  };

  const recommendedResults = recommendTracksByMood(tracks, selectedMood, energyLevel);
  const learningRecords = getMoodLearningRecords();
  const learnedEntries = Object.values(learningRecords);

  const handlePlayAll = () => {
    onPlayRecommendedQueue(
      recommendedResults.map((r) => r.track),
      selectedMood
    );
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xl bg-[#181818] border border-white/[0.1] rounded-2xl p-5 sm:p-6 shadow-2xl text-white max-h-[90vh] flex flex-col animate-scale-up"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.08] shrink-0">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
              フィーリング・ラジオ
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-neutral-200">
                自動学習
              </span>
            </h2>
            <p className="text-xs text-neutral-400 mt-0.5">今の気分に合わせて最適なミックスを瞬時に生成</p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 text-neutral-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean Underlined Tabs */}
        <div className="flex border-b border-white/[0.08] mb-4 shrink-0">
          <button
            onClick={() => setActiveTab('checkin')}
            className={`flex-1 py-3 text-xs font-bold transition-colors relative cursor-pointer ${
              activeTab === 'checkin' ? 'text-white' : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            気分チェックイン
            {activeTab === 'checkin' && <span className="absolute bottom-0 left-4 right-4 h-[2px] bg-white rounded-full" />}
          </button>
          <button
            onClick={() => setActiveTab('learning')}
            className={`flex-1 py-3 text-xs font-bold transition-colors relative flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'learning' ? 'text-white' : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            学習ステータス ({learnedEntries.length})
            {activeTab === 'learning' && <span className="absolute bottom-0 left-4 right-4 h-[2px] bg-white rounded-full" />}
          </button>
        </div>

        {/* Tab 1: Check-in & Recommendations */}
        {activeTab === 'checkin' && (
          <div className="overflow-y-auto flex-1 pr-1 space-y-5 no-scrollbar">
            {step === 'questions' ? (
              <>
                <div>
                  <label className="text-xs font-bold text-neutral-200 mb-2.5 block">
                    1. 今の気分やシチュエーションは？
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {MOOD_DEFINITIONS.map((mood) => {
                      const isSelected = selectedMood === mood.id;
                      return (
                        <button
                          key={mood.id}
                          onClick={() => setSelectedMood(mood.id)}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-white text-black border-white'
                              : 'bg-white/[0.05] border-white/[0.06] text-neutral-200 hover:bg-white/[0.1]'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <span>{moodIcons[mood.id]}</span>
                            <span className="text-xs font-bold">{mood.label}</span>
                          </div>
                          <p className={`text-[10px] line-clamp-1 ${isSelected ? 'text-neutral-700' : 'text-neutral-400'}`}>
                            {mood.tagline}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-neutral-200 mb-2.5 block">
                    2. 求めるエネルギー（テンション）
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'low' as const, label: '穏やか', desc: '静かで優しい音' },
                      { id: 'mid' as const, label: 'バランス', desc: '心地よいリズム' },
                      { id: 'high' as const, label: 'ハイテンション', desc: '気分を上げる' },
                    ].map((e) => {
                      const active = energyLevel === e.id;
                      return (
                        <button
                          key={e.id}
                          onClick={() => setEnergyLevel(e.id)}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'bg-white text-black border-white'
                              : 'bg-white/[0.05] border-white/[0.06] text-neutral-200 hover:bg-white/[0.1]'
                          }`}
                        >
                          <div className="text-xs font-bold">{e.label}</div>
                          <div className={`text-[10px] mt-0.5 ${active ? 'text-neutral-700' : 'text-neutral-400'}`}>
                            {e.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-neutral-200 mb-2.5 block">
                    3. 音のスタイル
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'vocal' as const, label: 'ボーカル重視', desc: '歌声・歌詞' },
                      { id: 'beat' as const, label: 'ビート重視', desc: 'リズム・低音' },
                      { id: 'acoustic' as const, label: 'アコースティック', desc: '生音・温もり' },
                    ].map((s) => {
                      const active = soundVibe === s.id;
                      return (
                        <button
                          key={s.id}
                          onClick={() => setSoundVibe(s.id)}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'bg-white text-black border-white'
                              : 'bg-white/[0.05] border-white/[0.06] text-neutral-200 hover:bg-white/[0.1]'
                          }`}
                        >
                          <div className="text-xs font-bold">{s.label}</div>
                          <div className={`text-[10px] mt-0.5 ${active ? 'text-neutral-700' : 'text-neutral-400'}`}>
                            {s.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => setStep('results')}
                    className="w-full py-3 rounded-full bg-white hover:bg-neutral-200 text-black font-bold text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>ミックスを生成する</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      提案ミックス ({recommendedResults.length}曲)
                    </h3>
                    <p className="text-xs text-neutral-400">
                      {MOOD_DEFINITIONS.find((m) => m.id === selectedMood)?.label}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setStep('questions')}
                      className="px-3 py-1.5 rounded-full text-xs bg-white/[0.08] text-neutral-200 hover:bg-white/[0.15] transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      選び直す
                    </button>
                    <button
                      onClick={handlePlayAll}
                      className="px-4 py-1.5 rounded-full text-xs font-bold bg-white text-black hover:bg-neutral-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      すべて再生
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-white/[0.06]">
                  {recommendedResults.map(({ track, score, isLearnedFavorite }) => (
                    <div
                      key={track.id}
                      onClick={() => {
                        onSelectTrack(track, selectedMood);
                        onClose();
                      }}
                      className="py-2.5 px-2 rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={track.thumbnail}
                          alt={track.title}
                          className="w-11 h-11 rounded-[4px] object-cover shrink-0 bg-neutral-900"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-white truncate">{track.title}</div>
                          <div className="text-xs text-neutral-400 truncate flex items-center gap-1.5 mt-0.5">
                            <span className="truncate">{track.artist}</span>
                            <span className="text-neutral-600">•</span>
                            <span className="text-emerald-400 font-medium shrink-0">相性 {score}%</span>
                            {isLearnedFavorite && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-white/10 text-white shrink-0">
                                定番
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0 ml-2" onClick={(e) => e.stopPropagation()}>
                        {onOpenAddToPlaylist && (
                          <button
                            onClick={() => onOpenAddToPlaylist(track)}
                            className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                            title="プレイリストに追加"
                            aria-label="プレイリストに追加"
                          >
                            <ListPlus className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => {
                            onSelectTrack(track, selectedMood);
                            onClose();
                          }}
                          className="w-8 h-8 rounded-full hover:bg-white/10 text-neutral-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                          title="再生"
                        >
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Learning Engine State */}
        {activeTab === 'learning' && (
          <div className="overflow-y-auto flex-1 pr-1 space-y-4 no-scrollbar">
            <div className="p-4 rounded-xl bg-white/[0.04] border border-white/[0.08]">
              <h4 className="text-sm font-bold text-white">リスニング傾向の自動学習</h4>
              <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                特定の気分で曲を最後まで聴いたり高評価すると、Resonaが曲と気分の相性スコアを自動で最適化します。
              </p>
            </div>

            {learnedEntries.length === 0 ? (
              <div className="text-center py-12 px-4 border border-dashed border-white/10 rounded-xl">
                <Brain className="w-9 h-9 text-neutral-600 mx-auto mb-2" />
                <h5 className="text-sm font-semibold text-neutral-300">まだ学習データがありません</h5>
                <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
                  気分を選んで再生すると、ここにあなた専用の相性データが蓄積されます。
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {learnedEntries.map((record) => {
                  const track = tracks.find((t) => t.id === record.trackId);
                  const mood = MOOD_DEFINITIONS.find((m) => m.id === record.moodId);
                  if (!track || !mood) return null;

                  return (
                    <div
                      key={`${record.moodId}_${record.trackId}`}
                      className="py-2.5 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={track.thumbnail}
                          alt={track.title}
                          className="w-10 h-10 rounded-[4px] object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-white truncate">{track.title}</div>
                          <div className="text-xs text-neutral-400 truncate">{track.artist}</div>
                        </div>
                      </div>

                      <div className="text-right shrink-0 ml-3">
                        <div className="text-xs font-bold text-white">{mood.label}</div>
                        <div className="text-[11px] text-neutral-400 mt-0.5">
                          親和度 {record.score}% • {record.listenCount}回
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
