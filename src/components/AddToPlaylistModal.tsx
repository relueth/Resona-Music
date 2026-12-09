import React, { useState } from 'react';
import {
  X,
  Plus,
  Check,
  Music,
} from 'lucide-react';
import { Track, Playlist } from '../types/music';

interface AddToPlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  track: Track | null;
  playlists: Playlist[];
  onCreatePlaylistAndAdd: (title: string, track: Track) => void;
  onToggleTrackInPlaylist: (playlistId: string, track: Track) => void;
}

export const AddToPlaylistModal: React.FC<AddToPlaylistModalProps> = ({
  isOpen,
  onClose,
  track,
  playlists,
  onCreatePlaylistAndAdd,
  onToggleTrackInPlaylist,
}) => {
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newPlaylistTitle, setNewPlaylistTitle] = useState('');

  if (!isOpen || !track) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlaylistTitle.trim();
    if (!trimmed) return;
    onCreatePlaylistAndAdd(trimmed, track);
    setNewPlaylistTitle('');
    setIsCreatingNew(false);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
    >
      <div
        className="relative w-full max-w-md bg-[#212121] border border-white/[0.1] rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between shrink-0">
          <h3 className="text-base font-bold text-white tracking-tight">プレイリストに保存</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-white/10 text-neutral-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="閉じる"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Selected Track Preview */}
        <div className="px-5 py-3 bg-white/[0.04] border-b border-white/[0.06] flex items-center gap-3 shrink-0">
          <img
            src={track.thumbnail}
            alt={track.title}
            className="w-11 h-11 rounded-[4px] object-cover shrink-0 bg-neutral-900"
          />
          <div className="min-w-0 flex-1">
            <h4 className="text-sm font-semibold text-white truncate">{track.title}</h4>
            <p className="text-xs text-neutral-400 truncate mt-0.5">{track.artist}</p>
          </div>
        </div>

        {/* Playlists List */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5 min-h-[180px] no-scrollbar">
          {playlists.length === 0 ? (
            <div className="py-8 text-center text-neutral-400 text-xs">
              まだプレイリストがありません
            </div>
          ) : (
            playlists.map((pl) => {
              const isIncluded = pl.tracks.some(
                (t) => t.id === track.id || t.youtubeId === track.youtubeId
              );

              return (
                <div
                  key={pl.id}
                  onClick={() => onToggleTrackInPlaylist(pl.id, track)}
                  className="px-2.5 py-2.5 rounded-lg hover:bg-white/[0.08] transition-colors cursor-pointer flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-11 h-11 rounded-[4px] overflow-hidden shrink-0 bg-neutral-800">
                      {pl.coverImage ? (
                        <img
                          src={pl.coverImage}
                          alt={pl.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-neutral-500">
                          <Music className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-white truncate">
                        {pl.title}
                      </div>
                      <div className="text-xs text-neutral-400 mt-0.5">
                        {pl.tracks.length} 曲 {pl.isCurated ? '• 公式' : ''}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 ml-3">
                    {isIncluded ? (
                      <div className="w-6 h-6 rounded-full bg-white text-black flex items-center justify-center">
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </div>
                    ) : (
                      <div className="w-6 h-6 rounded-full border border-white/30 group-hover:border-white flex items-center justify-center transition-colors" />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer: New Playlist / Done */}
        <div className="p-4 border-t border-white/[0.08] bg-[#181818] shrink-0">
          {!isCreatingNew ? (
            <div className="flex items-center justify-between gap-3">
              <button
                onClick={() => setIsCreatingNew(true)}
                className="px-4 py-2 rounded-full bg-white hover:bg-neutral-200 text-black font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>新しいプレイリスト</span>
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-full text-neutral-300 hover:text-white hover:bg-white/10 text-xs font-semibold transition-colors cursor-pointer"
              >
                完了
              </button>
            </div>
          ) : (
            <form onSubmit={handleCreate} className="space-y-2.5 animate-fade-in">
              <input
                type="text"
                autoFocus
                value={newPlaylistTitle}
                onChange={(e) => setNewPlaylistTitle(e.target.value)}
                placeholder="プレイリストのタイトルを入力..."
                className="w-full bg-transparent border-b border-white/30 focus:border-white py-2 text-sm text-white placeholder-neutral-500 focus:outline-none"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingNew(false);
                    setNewPlaylistTitle('');
                  }}
                  className="px-3.5 py-1.5 rounded-full hover:bg-white/10 text-neutral-300 text-xs font-semibold transition-colors cursor-pointer"
                >
                  キャンセル
                </button>
                <button
                  type="submit"
                  disabled={!newPlaylistTitle.trim()}
                  className="px-4 py-1.5 rounded-full bg-white hover:bg-neutral-200 disabled:opacity-40 text-black text-xs font-bold transition-colors cursor-pointer"
                >
                  作成して追加
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
