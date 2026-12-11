export interface SyncedLyricLine {
  time: number; // in seconds
  text: string;
}

export interface Track {
  id: string;
  youtubeId: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // in seconds
  thumbnail: string;
  genre: string;
  moodTags: Array<'focus' | 'chill' | 'motivate' | 'emotional' | 'drive' | 'sleep' | 'party'>;
  energy: 'low' | 'mid' | 'high';
  audioBitrate?: string;
  syncedLyrics?: SyncedLyricLine[];
  durationText?: string;
  viewCountText?: string;
  publishedTimeText?: string;
  isLive?: boolean;
  isLiveArchive?: boolean;
}

export interface Playlist {
  id: string;
  title: string;
  description: string;
  coverImage: string;
  tracks: Track[];
  isCurated?: boolean;
  youtubePlaylistId?: string;
  createdAt?: number;
}

export type MoodId = 'focus' | 'chill' | 'motivate' | 'emotional' | 'drive' | 'sleep' | 'party';

export interface MoodOption {
  id: MoodId;
  label: string;
  tagline: string;
  color: string;
  secondaryColor: string;
  accentHex: string;
  iconName: string;
}

export interface MoodLearningRecord {
  moodId: MoodId;
  trackId: string;
  listenCount: number;
  completedCount: number;
  liked: boolean;
  score: number; // 0 to 100
  lastUpdated: number;
}

export interface EqualizerBands {
  band60: number;   // -12dB to +12dB
  band230: number;
  band910: number;
  band3600: number;
  band14000: number;
}
