import { Track } from '../types/music';

export interface MediaSessionCallbacks {
  onPlay: () => void;
  onPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSeekTo?: (time: number) => void;
  onSeekForward?: (seconds: number) => void;
  onSeekBackward?: (seconds: number) => void;
}

/**
 * Configure standard Web MediaSession API.
 * This directly supports:
 * - Bluetooth headphones/earphones inline remote buttons (Play/Pause/Next/Prev)
 * - Android & iOS lock screen playback controls
 * - Smart watches and car Android Auto media controllers
 */
export function setupMediaSession(
  track: Track | null,
  callbacks: MediaSessionCallbacks,
  hideArtwork = false
) {
  if (typeof window === 'undefined' || !('mediaSession' in navigator)) {
    return;
  }

  if (!track) {
    navigator.mediaSession.metadata = null;
    return;
  }

  // Set rich metadata with optional artwork hiding for privacy
  navigator.mediaSession.metadata = new MediaMetadata({
    title: track.title,
    artist: track.artist,
    album: track.album || 'Resona Music',
    artwork: hideArtwork
      ? []
      : [
          {
            src: track.thumbnail,
            sizes: '512x512',
            type: 'image/jpeg',
          },
          {
            src: track.thumbnail,
            sizes: '256x256',
            type: 'image/jpeg',
          },
        ],
  });

  // Action Handlers (Headphones & Earphones remote clicks)
  try {
    navigator.mediaSession.setActionHandler('play', () => {
      callbacks.onPlay();
    });
  } catch {}

  try {
    navigator.mediaSession.setActionHandler('pause', () => {
      callbacks.onPause();
    });
  } catch {}

  try {
    navigator.mediaSession.setActionHandler('previoustrack', () => {
      callbacks.onPrevious();
    });
  } catch {}

  try {
    navigator.mediaSession.setActionHandler('nexttrack', () => {
      callbacks.onNext();
    });
  } catch {}

  try {
    navigator.mediaSession.setActionHandler('seekbackward', (details) => {
      const skipTime = details.seekOffset || 10;
      if (callbacks.onSeekBackward) {
        callbacks.onSeekBackward(skipTime);
      }
    });
  } catch {}

  try {
    navigator.mediaSession.setActionHandler('seekforward', (details) => {
      const skipTime = details.seekOffset || 10;
      if (callbacks.onSeekForward) {
        callbacks.onSeekForward(skipTime);
      }
    });
  } catch {}

  try {
    navigator.mediaSession.setActionHandler('seekto', (details) => {
      if (details.seekTime !== undefined && callbacks.onSeekTo) {
        callbacks.onSeekTo(details.seekTime);
      }
    });
  } catch {}
}

export function updateMediaSessionPlaybackState(state: 'playing' | 'paused' | 'none') {
  if (typeof window === 'undefined' || !('mediaSession' in navigator)) return;
  navigator.mediaSession.playbackState = state;
}

export function updateMediaSessionPosition(position: number, duration: number, playbackRate = 1) {
  if (
    typeof window === 'undefined' ||
    !('mediaSession' in navigator) ||
    !('setPositionState' in navigator.mediaSession)
  ) {
    return;
  }

  try {
    if (duration > 0 && position <= duration) {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate,
        position,
      });
    }
  } catch {
    // Ignore transient position state sync mismatch
  }
}
