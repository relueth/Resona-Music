import React, { useState } from 'react';
import { Sliders, Volume2, Sparkles, Headphones, X, Check } from 'lucide-react';
import { EqualizerBands } from '../types/music';

interface AudioEqualizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  bands: EqualizerBands;
  onBandsChange: (bands: EqualizerBands) => void;
  bassBoost: number;
  onBassBoostChange: (value: number) => void;
  spatialAudio: boolean;
  onSpatialAudioChange: (enabled: boolean) => void;
  hiResMode: boolean;
  onHiResModeChange: (enabled: boolean) => void;
}

const PRESETS: Record<string, EqualizerBands> = {
  flat: { band60: 0, band230: 0, band910: 0, band3600: 0, band14000: 0 },
  bass: { band60: 8, band230: 6, band910: 0, band3600: 2, band14000: 1 },
  vocal: { band60: -2, band230: 0, band910: 6, band3600: 5, band14000: 3 },
  acoustic: { band60: 3, band230: 2, band910: 1, band3600: 4, band14000: 6 },
  rock: { band60: 6, band230: 4, band910: -1, band3600: 5, band14000: 6 },
  spatial: { band60: 4, band230: 2, band910: 3, band3600: 6, band14000: 8 },
};

export const AudioEqualizerModal: React.FC<AudioEqualizerModalProps> = ({
  isOpen,
  onClose,
  bands,
  onBandsChange,
  bassBoost,
  onBassBoostChange,
  spatialAudio,
  onSpatialAudioChange,
  hiResMode,
  onHiResModeChange,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<string>('spatial');

  if (!isOpen) return null;

  const handlePresetSelect = (presetKey: string) => {
    setSelectedPreset(presetKey);
    onBandsChange(PRESETS[presetKey]);
    if (presetKey === 'bass') {
      onBassBoostChange(80);
    } else if (presetKey === 'spatial') {
      onSpatialAudioChange(true);
      onBassBoostChange(45);
    }
  };

  const updateBand = (bandKey: keyof EqualizerBands, value: number) => {
    setSelectedPreset('custom');
    onBandsChange({
      ...bands,
      [bandKey]: value,
    });
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-[#181818] border border-white/[0.1] rounded-2xl p-5 sm:p-6 shadow-2xl text-white max-h-[90vh] overflow-y-auto no-scrollbar animate-scale-up"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-white/10 text-white flex items-center justify-center">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-white">イコライザー & 音質設定</h2>
              <p className="text-xs text-neutral-400">5バンドEQ・空間オーディオ</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 text-neutral-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hi-Res Switch */}
        <div className="mt-4 p-4 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-[#ff0033] shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white">Hi-Res 音質補正</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-neutral-200 font-medium">
                  256kbps
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5">高音域の輪郭をクリアにし、最大音質で再生</p>
            </div>
          </div>
          <button
            onClick={() => onHiResModeChange(!hiResMode)}
            className={`w-11 h-6 rounded-full transition-colors relative p-0.5 shrink-0 cursor-pointer ${
              hiResMode ? 'bg-white' : 'bg-neutral-700'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full transition-transform ${
                hiResMode ? 'translate-x-5 bg-black' : 'translate-x-0 bg-neutral-300'
              }`}
            />
          </button>
        </div>

        {/* Spatial & Bass Boost */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
          <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.06]">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Headphones className="w-4 h-4 text-neutral-300" />
                <span>3D 空間オーディオ</span>
              </div>
              <button
                onClick={() => onSpatialAudioChange(!spatialAudio)}
                className={`w-9 h-5 rounded-full transition-colors relative p-0.5 cursor-pointer ${
                  spatialAudio ? 'bg-white' : 'bg-neutral-700'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full transition-transform ${
                    spatialAudio ? 'translate-x-4 bg-black' : 'translate-x-0 bg-neutral-300'
                  }`}
                />
              </button>
            </div>
            <p className="text-[11px] text-neutral-400">立体的な音場ステージを再現</p>
          </div>

          <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.06]">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Volume2 className="w-4 h-4 text-neutral-300" />
                <span>低音ブースト</span>
              </div>
              <span className="text-xs font-medium text-neutral-300 tabular-nums">{bassBoost}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={bassBoost}
              onChange={(e) => onBassBoostChange(Number(e.target.value))}
              className="w-full ytm-range"
            />
          </div>
        </div>

        {/* Presets */}
        <div className="mt-5">
          <label className="text-xs font-semibold text-neutral-400 mb-2 block">プリセット</label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'spatial', label: 'ハイレゾ空間' },
              { id: 'bass', label: '重低音' },
              { id: 'vocal', label: 'ボーカル' },
              { id: 'rock', label: 'ロック' },
              { id: 'acoustic', label: 'アコースティック' },
              { id: 'flat', label: 'フラット' },
            ].map((p) => {
              const active = selectedPreset === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => handlePresetSelect(p.id)}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all flex items-center justify-center gap-1 cursor-pointer ${
                    active
                      ? 'bg-white text-black border-white'
                      : 'bg-white/[0.05] border-white/[0.06] text-neutral-200 hover:bg-white/[0.1]'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 5-Band EQ */}
        <div className="mt-5 p-4 rounded-xl bg-white/[0.04] border border-white/[0.06]">
          <div className="flex items-center justify-between mb-3 text-xs text-neutral-400">
            <span>周波数帯域 (-12dB 〜 +12dB)</span>
            <span className="font-mono text-[11px] text-neutral-500">5-Band EQ</span>
          </div>

          <div className="grid grid-cols-5 gap-2 items-end h-44 pb-1">
            {[
              { key: 'band60' as const, label: '60 Hz', sub: 'サブベース' },
              { key: 'band230' as const, label: '230 Hz', sub: '低音' },
              { key: 'band910' as const, label: '910 Hz', sub: '中音域' },
              { key: 'band3600' as const, label: '3.6 kHz', sub: 'ボーカル' },
              { key: 'band14000' as const, label: '14 kHz', sub: '高音域' },
            ].map(({ key, label, sub }) => (
              <div key={key} className="flex flex-col items-center h-full justify-between">
                <span className="text-[11px] font-medium text-neutral-300 tabular-nums">
                  {bands[key] > 0 ? `+${bands[key]}` : bands[key]}dB
                </span>
                <div className="relative flex items-center justify-center h-28">
                  <input
                    type="range"
                    min="-12"
                    max="12"
                    value={bands[key]}
                    onChange={(e) => updateBand(key, Number(e.target.value))}
                    className="h-28 -rotate-90 w-28 ytm-range"
                  />
                </div>
                <div className="text-center mt-1">
                  <div className="text-[11px] font-semibold text-white">{label}</div>
                  <div className="text-[10px] text-neutral-500 truncate max-w-[54px]">{sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-full bg-white hover:bg-neutral-200 text-black font-bold text-sm transition-colors cursor-pointer"
          >
            設定を適用
          </button>
        </div>
      </div>
    </div>
  );
};
