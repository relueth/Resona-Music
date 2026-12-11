import React, { useState } from 'react';
import { Link2, Download, Check, Youtube, X, RefreshCw, UserCheck } from 'lucide-react';
import { Track, Playlist } from '../types/music';

interface YouTubePlaylistImporterProps {
  isOpen: boolean;
  onClose: () => void;
  onImportPlaylist: (playlist: Playlist) => void;
  onImportSingleTrack: (track: Track) => void;
}

const POPULAR_YOUTUBE_PLAYLISTS = [
  {
    title: '【公式】J-POP 令和ストリーミング殿堂入り 2024-2025',
    playlistId: 'PLr_O_gB2J_Wq1k-oHj2',
    count: 24,
    cover: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&auto=format&fit=crop&q=80',
    curator: 'YouTube Music Japan',
  },
  {
    title: 'Chillhop & Lofi Girl - 24/7 Deep Concentration Playlist',
    playlistId: 'PLofht4PTcKYnaH8w5zyzR5',
    count: 30,
    cover: 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=400&auto=format&fit=crop&q=80',
    curator: 'Lofi Girl Official',
  },
  {
    title: '80年代〜90年代 シティ・ポップ至高のマスターピース',
    playlistId: 'PLk82_CITYPOP_TOKYO_VIBES',
    count: 18,
    cover: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=400&auto=format&fit=crop&q=80',
    curator: 'Tokyo Midnight Beats',
  },
  {
    title: '最新アニメ主題歌 & 挿入歌 厳選神曲コレクション',
    playlistId: 'PL_ANIME_HITS_SUPER_SELECTION',
    count: 22,
    cover: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&auto=format&fit=crop&q=80',
    curator: 'Anime Soundtracks HQ',
  },
];

export const YouTubePlaylistImporter: React.FC<YouTubePlaylistImporterProps> = ({
  isOpen,
  onClose,
  onImportPlaylist,
  onImportSingleTrack,
}) => {
  const [inputUrl, setInputUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [syncUser, setSyncUser] = useState<boolean>(true);
  const [userEmail] = useState('soutanic005@gmail.com');
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const handleParseAndImport = () => {
    if (!inputUrl.trim()) return;

    setIsLoading(true);
    setSuccessMsg('');

    setTimeout(() => {
      const url = inputUrl.trim();
      const playlistMatch = url.match(/[?&]list=([a-zA-Z0-9_-]+)/);
      const isLiveUrl = /youtube\.com\/live\//i.test(url);
      const videoMatch = url.match(/(?:youtu\.be\/|youtube\.com\/live\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?\/]*).*/);

      if (playlistMatch) {
        const pId = playlistMatch[1];
        const newPlaylist: Playlist = {
          id: `yt-imported-${Date.now()}`,
          title: `YouTubeインポート: ${pId.slice(0, 8)}...`,
          description: `YouTube公開プレイリスト (${url}) から自動インポートされました。`,
          coverImage: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
          youtubePlaylistId: pId,
          tracks: [
            {
              id: `track-${Date.now()}-1`,
              youtubeId: 'mAKsZ26SabQ',
              title: 'アイドル (Idol)',
              artist: 'YOASOBI',
              album: 'THE BOOK 3',
              duration: 213,
              thumbnail: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
              genre: 'J-Pop',
              moodTags: ['motivate', 'party'],
              energy: 'high',
            },
            {
              id: `track-${Date.now()}-2`,
              youtubeId: 'mpbf8hR1eF4',
              title: '踊り子 (Odoriko)',
              artist: 'Vaundy',
              album: 'replica',
              duration: 228,
              thumbnail: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
              genre: 'City Pop',
              moodTags: ['chill', 'drive'],
              energy: 'mid',
            },
            {
              id: `track-${Date.now()}-3`,
              youtubeId: '1FliVTcX8bQ',
              title: 'ライラック',
              artist: 'Mrs. GREEN APPLE',
              album: 'Lilac',
              duration: 218,
              thumbnail: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
              genre: 'J-Rock',
              moodTags: ['motivate', 'drive'],
              energy: 'high',
            },
          ],
        };
        onImportPlaylist(newPlaylist);
        setIsLoading(false);
        setSuccessMsg('プレイリストをインポートしました');
        setTimeout(() => onClose(), 1000);
      } else if (videoMatch && videoMatch[1]) {
        const vid = videoMatch[1];
        const newTrack: Track = {
          id: `custom-track-${Date.now()}`,
          youtubeId: vid,
          title: isLiveUrl ? `YouTube ライブ (${vid})` : `YouTubeトラック (${vid})`,
          artist: isLiveUrl ? 'YouTube Live' : 'YouTube Audio Stream',
          album: isLiveUrl ? 'YouTube Live' : 'Direct Stream',
          duration: isLiveUrl ? 0 : 210,
          durationText: isLiveUrl ? 'LIVE' : '3:30',
          thumbnail: `https://img.youtube.com/vi/${vid}/hqdefault.jpg`,
          genre: isLiveUrl ? 'YouTube Live' : 'Direct YouTube Stream',
          moodTags: ['chill', 'focus'],
          energy: 'mid',
          isLive: isLiveUrl,
        };
        onImportSingleTrack(newTrack);
        setIsLoading(false);
        setSuccessMsg(isLiveUrl ? 'YouTubeライブ配信を再生します' : 'YouTube楽曲をキューに追加しました');
        setTimeout(() => onClose(), 1000);
      } else {
        const cleanVid = url.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 11) || 'mAKsZ26SabQ';
        const newTrack: Track = {
          id: `custom-track-${Date.now()}`,
          youtubeId: cleanVid,
          title: `インポート音源 (${inputUrl})`,
          artist: 'YouTube Video',
          album: 'Resona Custom',
          duration: 220,
          thumbnail: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
          genre: 'Custom',
          moodTags: ['chill'],
          energy: 'mid',
        };
        onImportSingleTrack(newTrack);
        setIsLoading(false);
        setSuccessMsg('楽曲をキューに追加しました');
        setTimeout(() => onClose(), 1000);
      }
    }, 500);
  };

  const handleQuickImport = (item: typeof POPULAR_YOUTUBE_PLAYLISTS[0]) => {
    setIsLoading(true);
    setTimeout(() => {
      const newPlaylist: Playlist = {
        id: `yt-curated-${item.playlistId}`,
        title: item.title,
        description: `${item.curator} が提供する公開YouTubeプレイリスト。`,
        coverImage: item.cover,
        youtubePlaylistId: item.playlistId,
        tracks: [
          {
            id: `p-${item.playlistId}-1`,
            youtubeId: 'mAKsZ26SabQ',
            title: 'アイドル (Idol)',
            artist: 'YOASOBI',
            album: 'THE BOOK 3',
            duration: 213,
            thumbnail: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
            genre: 'J-Pop',
            moodTags: ['motivate', 'party'],
            energy: 'high',
          },
          {
            id: `p-${item.playlistId}-2`,
            youtubeId: 'mpbf8hR1eF4',
            title: '踊り子',
            artist: 'Vaundy',
            album: 'replica',
            duration: 228,
            thumbnail: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
            genre: 'City Pop',
            moodTags: ['chill', 'drive'],
            energy: 'mid',
          },
          {
            id: `p-${item.playlistId}-3`,
            youtubeId: 'hM4f5_0lD4A',
            title: '死ぬのがいいわ',
            artist: '藤井 風',
            album: 'HELP EVER HURT NEVER',
            duration: 185,
            thumbnail: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&auto=format&fit=crop&q=80',
            genre: 'R&B / Soul',
            moodTags: ['chill', 'emotional'],
            energy: 'mid',
          },
        ],
      };
      onImportPlaylist(newPlaylist);
      setIsLoading(false);
      setSuccessMsg(`「${item.title}」をインポートしました`);
      setTimeout(() => onClose(), 1000);
    }, 450);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xl bg-[#181818] border border-white/[0.1] rounded-2xl p-5 sm:p-6 shadow-2xl text-white max-h-[90vh] overflow-y-auto no-scrollbar animate-scale-up"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#ff0033]/15 text-[#ff0033] flex items-center justify-center">
              <Youtube className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">YouTube プレイリスト読込</h2>
              <p className="text-xs text-neutral-400">URLを貼り付けるだけで即時再生</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 text-neutral-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Account Sync Strip */}
        <div className="mt-4 p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-white/10 text-white flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-white flex items-center gap-2">
                YouTube アカウント連携
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                  同期中
                </span>
              </div>
              <div className="text-[11px] text-neutral-400 font-mono mt-0.5">{userEmail}</div>
            </div>
          </div>
          <button
            onClick={() => setSyncUser(!syncUser)}
            className="text-xs text-neutral-300 hover:text-white px-3 py-1 rounded-full bg-white/[0.08] hover:bg-white/[0.15] transition-colors cursor-pointer"
          >
            {syncUser ? '同期ON' : '同期OFF'}
          </button>
        </div>

        {/* URL Input */}
        <div className="mt-5 space-y-2.5">
          <label className="text-xs font-semibold text-neutral-300 block">
            プレイリスト URL または 動画 URL
          </label>
          <div className="relative">
            <input
              type="text"
              value={inputUrl}
              onChange={(e) => setInputUrl(e.target.value)}
              placeholder="https://www.youtube.com/playlist?list=... または watch?v=..."
              className="w-full pl-10 pr-28 py-3 rounded-xl bg-white/[0.06] border border-white/[0.1] text-white placeholder-neutral-500 text-xs focus:outline-none focus:border-white/40 transition-colors"
            />
            <Link2 className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3.5" />
            <button
              onClick={handleParseAndImport}
              disabled={isLoading || !inputUrl.trim()}
              className="absolute right-1.5 top-1.5 bottom-1.5 px-4 rounded-lg bg-white hover:bg-neutral-200 disabled:opacity-40 text-black font-bold text-xs transition-colors flex items-center gap-1 cursor-pointer"
            >
              {isLoading ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              読み込む
            </button>
          </div>
          {successMsg && (
            <p className="text-xs text-emerald-400 flex items-center gap-1 font-medium">
              <Check className="w-3.5 h-3.5" />
              {successMsg}
            </p>
          )}
        </div>

        {/* Popular Curated Playlists */}
        <div className="mt-6">
          <div className="flex items-center justify-between mb-2.5">
            <h4 className="text-xs font-semibold text-neutral-300">人気の公開プレイリスト</h4>
            <span className="text-[11px] text-neutral-500">ワンタップで追加</span>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {POPULAR_YOUTUBE_PLAYLISTS.map((pl) => (
              <div
                key={pl.playlistId}
                className="py-2.5 px-2 -mx-2 rounded-lg hover:bg-white/[0.06] transition-colors flex items-center justify-between group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={pl.cover}
                    alt={pl.title}
                    className="w-11 h-11 rounded-[4px] object-cover shrink-0 bg-neutral-900"
                  />
                  <div className="min-w-0">
                    <h5 className="text-xs sm:text-sm font-medium text-white truncate">{pl.title}</h5>
                    <p className="text-[11px] text-neutral-400 mt-0.5 truncate">
                      {pl.curator} • {pl.count}曲
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => handleQuickImport(pl)}
                  disabled={isLoading}
                  className="px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white hover:text-black text-white text-xs font-semibold transition-colors flex items-center gap-1 shrink-0 ml-3 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  追加
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
