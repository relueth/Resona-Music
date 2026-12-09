import { Track } from './music';

export interface ArtistAlbum {
  id: string;
  title: string;
  year: string;
  coverImage: string;
  trackCount: number;
}

export interface Artist {
  id: string;
  name: string;
  avatar: string;
  bannerImage: string;
  monthlyListeners: string;
  monthlyListenersCount: number;
  bio: string;
  genre: string;
  verified: boolean;
  followersCount: string;
  topTracks: Track[];
  latestTracks: Track[];
  albums: ArtistAlbum[];
}
