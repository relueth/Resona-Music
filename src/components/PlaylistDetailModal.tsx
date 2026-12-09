import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Play,
  Pause,
  Shuffle,
  Trash2,
  Heart,
  ListPlus,
  Share2,
  Music,
  Search,
} from 'lucide-react';
import { Playlist, Track } from '../types/music';

interface PlaylistDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  playlist: Playlist | null;
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track, queue?: Track[]) => void;
  onPlayAll: (playlist: Playlist) => void;
  onShufflePlay: (playlist: Playlist) => void;
  onRemoveTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  onDeletePlaylist?: (playlistId: string) => void;
  onOpenArtist: (artistName: string) => void;
  likedTrackIds: string[];
  onToggleLikeTrack: (trackId: string) => void;
  onOpenAddToPlaylist: (track: Track) => void;
}

export const PlaylistDetailModal: React.FC<PlaylistDetailModalProps> = ({
  isOpen,
  onClose,
  playlist,
  currentTrack,
  isPlaying,
  onPlayTrack,
  onPlayAll,
  onShufflePlay,
  onRemoveTrackFromPlaylist,
  onDeletePlaylist,
  onOpenArtist,
  likedTrackIds,
  onToggleLikeTrack,
  onOpenAddToPlaylist,
}) => {
  const [filterQuery, setFilterQuery] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setFilterQuery('');
    setConfirmDelete(false);
  }, [playlist?.id, isOpen]);

  if (!isOpen || !playlist) return null;

  const displayedTracks = playlist.tracks.filter((t) => {
    if (!filterQuery.trim()) return true;
    const q = filterQuery.toLowerCase().trim();
    return (
      t.title.toLowerCase().includes(q) ||
      t.artist.toLowerCase().includes(q) ||
      (t.album && t.album.toLowerCase().includes(q))
    );
  });

  const totalDurationSeconds = playlist.tracks.reduce((acc, t) => acc + (t.duration || 210), 0);
  const totalMinutes = Math.floor(totalDurationSeconds / 60);

  const formatDuration = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#030303] text-white flex flex-col font-sans select-none animate-fade-in no-scrollbar">
      {/* Top Floating Navigation */}
      <div className="sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 h-14 bg-[#030303]/95 border-b border-white/[0.06]">
        <button
          onClick={onClose}
          className="w-10 h-10 rounded-full hover:bg-white/10 active:scale-90 flex items-center justify-center text-white transition-all cursor-pointer"
          title="閉じる"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="text-sm font-bold text-white truncate max-w-[200px] sm:max-w-md">
          {playlist.title}
        </div>

        <div className="flex items-center gap-1.5">
          {onDeletePlaylist && !playlist.isCurated && (
            confirmDelete ? (
              <div className="flex items-center gap-1.5 animate-fade-in">
                <button
                  onClick={() => {
                    onDeletePlaylist(playlist.id);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#ff0033] hover:bg-red-600 text-white text-xs font-bold cursor-pointer"
                >
                  削除する
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-neutral-200 text-xs font-medium cursor-pointer"
                >
                  キャンセル
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                className="w-10 h-10 rounded-full hover:bg-white/10 text-neutral-300 hover:text-red-400 flex items-center justify-center transition-colors cursor-pointer"
                title="プレイリストを削除"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )
          )}

          <button
            onClick={() => {
              if (navigator.share) {
                navigator
                  .share({
                    title: `${playlist.title} - Resona Music`,
                    text: `プレイリスト「${playlist.title}」をチェック`,
                    url: window.location.href,
                  })
                  .catch(() => {});
              }
            }}
            className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-neutral-300 hover:text-white transition-colors cursor-pointer"
            title="共有"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Lightweight Gradient Header */}
      <div className="relative w-full overflow-hidden bg-gradient-to-b from-[#23141a] via-[#0e0e0e] to-[#030303]">

        <div className="relative max-w-5xl mx-auto px-5 sm:px-8 pt-8 pb-6 flex flex-col sm:flex-row items-center sm:items-end gap-6 sm:gap-8">
          {/* Crisp Square Cover Art */}
          <div className="relative w-44 h-44 sm:w-52 sm:h-52 rounded-lg overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.75)] shrink-0 bg-neutral-900 border border-white/[0.08]">
            {playlist.coverImage ? (
              <img
                src={playlist.coverImage}
                alt={playlist.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-neutral-600 bg-neutral-900">
                <Music className="w-16 h-16" />
              </div>
            )}
          </div>

          {/* Details & Actions */}
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="text-xs font-semibold text-neutral-300 mb-1.5">
              {playlist.isCurated ? '公式プレイリスト' : 'マイプレイリスト'}
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight line-clamp-2 leading-tight">
              {playlist.title}
            </h1>

            {playlist.description && (
              <p className="text-xs sm:text-sm text-neutral-400 mt-2 line-clamp-2 leading-relaxed max-w-2xl">
                {playlist.description}
              </p>
            )}

            <div className="text-xs text-neutral-400 mt-2 font-medium">
              {playlist.tracks.length} 曲 • 約 {totalMinutes} 分
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-5">
              <button
                onClick={() => onPlayAll(playlist)}
                disabled={playlist.tracks.length === 0}
                className="px-6 py-2.5 rounded-full bg-white hover:bg-neutral-200 disabled:opacity-40 text-black font-bold text-sm shadow-lg flex items-center gap-2 transition-all cursor-pointer active:scale-95"
              >
                <Play className="w-4 h-4 fill-current ml-0.5" />
                <span>再生</span>
              </button>

              <button
                onClick={() => onShufflePlay(playlist)}
                disabled={playlist.tracks.length === 0}
                className="px-5 py-2.5 rounded-full bg-white/[0.1] hover:bg-white/[0.18] active:scale-95 disabled:opacity-40 text-white border border-white/[0.12] font-semibold text-sm flex items-center gap-2 transition-all cursor-pointer"
              >
                <Shuffle className="w-4 h-4" />
                <span>シャッフル</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Track List Section */}
      <div className="flex-1 max-w-5xl w-full mx-auto px-5 sm:px-8 py-4 space-y-4 pb-36">
        {playlist.tracks.length > 5 && (
          <div className="relative max-w-sm">
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="プレイリスト内を検索..."
              className="w-full bg-white/[0.06] border border-white/[0.08] rounded-lg py-2 pl-9 pr-4 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-white/30"
            />
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-2.5" />
          </div>
        )}

        <div className="divide-y divide-white/[0.06]">
          {displayedTracks.length === 0 ? (
            <div className="py-16 text-center text-neutral-400 space-y-2">
              <Music className="w-10 h-10 mx-auto text-neutral-600" />
              <p className="text-sm font-medium">
                {filterQuery ? '条件に一致する楽曲が見つかりませんでした' : 'プレイリストにまだ曲がありません'}
              </p>
              <p className="text-xs text-neutral-500">
                楽曲の横にある「プレイリストに追加」アイコンからいつでも追加できます
              </p>
            </div>
          ) : (
            displayedTracks.map((track, idx) => {
              const isCurrent =
                currentTrack?.id === track.id || currentTrack?.youtubeId === track.youtubeId;
              const isLiked = likedTrackIds.includes(track.id);

              return (
                <div
                  key={`${track.id}-${idx}`}
                  onClick={() => onPlayTrack(track, displayedTracks)}
                  className={`py-2.5 px-2 sm:px-3 -mx-2 sm:-mx-3 rounded-lg transition-colors cursor-pointer flex items-center justify-between group ${
                    isCurrent ? 'bg-white/[0.09]' : 'hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="w-6 text-center text-xs font-medium text-neutral-400 shrink-0 tabular-nums">
                      {isCurrent && isPlaying ? (
                        <div className="h-3.5 flex items-end justify-center gap-[2px]">
                          <span className="w-[3px] bg-white rounded-full eq-bar-1" />
                          <span className="w-[3px] bg-white rounded-full eq-bar-2" />
                          <span className="w-[3px] bg-white rounded-full eq-bar-3" />
                        </div>
                      ) : (
                        idx + 1
                      )}
                    </div>

                    <div className="relative w-11 h-11 rounded-[4px] overflow-hidden shrink-0 bg-neutral-900">
                      <img
                        src={track.thumbnail}
                        alt={track.title}
                        className="w-full h-full object-cover"
                      />
                      <div
                        className={`absolute inset-0 bg-black/55 flex items-center justify-center transition-opacity ${
                          isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="w-4 h-4 fill-white text-white" />
                        ) : (
                          <Play className="w-4 h-4 fill-white text-white ml-0.5" />
                        )}
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className={`text-sm font-medium truncate ${isCurrent ? 'text-white font-semibold' : 'text-white'}`}>
                        {track.title}
                      </h4>
                      <div className="text-xs text-neutral-400 truncate mt-0.5 flex items-center gap-1.5">
                        <span className="truncate">{track.artist}</span>
                        <span className="text-neutral-600 shrink-0">•</span>
                        <span className="text-neutral-500 truncate">{track.album || 'シングル'}</span>
                      </div>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-0.5 sm:gap-1 shrink-0 ml-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => onOpenAddToPlaylist(track)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                      title="他のプレイリストに追加"
                    >
                      <ListPlus className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => onToggleLikeTrack(track.id)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                      title="お気に入り"
                    >
                      <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#ff0033] text-[#ff0033]' : ''}`} />
                    </button>

                    <button
                      onClick={() => onRemoveTrackFromPlaylist(playlist.id, track.id)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-red-400 hover:bg-white/10 transition-colors cursor-pointer"
                      title="このプレイリストから削除"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    <span className="text-xs text-neutral-400 tabular-nums w-10 text-right hidden sm:inline-block">
                      {track.durationText || formatDuration(track.duration)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
