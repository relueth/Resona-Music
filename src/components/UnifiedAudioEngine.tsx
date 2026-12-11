import React, {
  useEffect,
  useRef,
  useState,
  forwardRef,
  useImperativeHandle,
  useCallback,
} from 'react';
import { YouTubeAudioPlayer, YouTubePlayerRef } from './YouTubeAudioPlayer';

export interface UnifiedAudioEngineRef {
  play: () => void;
  pause: () => void;
  replay: () => void;
  seekTo: (seconds: number) => void;
  setVolume: (volume: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  requestPiP?: () => Promise<void>;
  engineMode: 'native_stream' | 'youtube_embed';
}

interface UnifiedAudioEngineProps {
  instanceId?: string;
  youtubeId: string;
  isLive?: boolean;
  isLiveArchive?: boolean;
  isPlaying: boolean;
  volume: number;
  isMuted: boolean;
  repeatMode: 'off' | 'all' | 'one';
  onTimeUpdate: (currentTime: number, duration: number) => void;
  onTrackEnded: () => void;
  onEngineChange?: (mode: 'native_stream' | 'youtube_embed') => void;
  onError?: (err: any) => void;
}

export const UnifiedAudioEngine = React.memo(
  forwardRef<UnifiedAudioEngineRef, UnifiedAudioEngineProps>(
  (
    {
      instanceId = 'main',
      youtubeId,
      isLive = false,
      isLiveArchive = false,
      isPlaying,
      volume,
      isMuted,
      repeatMode,
      onTimeUpdate,
      onTrackEnded,
      onEngineChange,
      onError,
    },
    ref
  ) => {
    const [engineMode, setEngineMode] = useState<'native_stream' | 'youtube_embed'>('youtube_embed');
    const audioElementRef = useRef<HTMLAudioElement | null>(null);
    const ytPlayerRef = useRef<YouTubePlayerRef | null>(null);

    const isPlayingRef = useRef(isPlaying);
    isPlayingRef.current = isPlaying;

    const volumeRef = useRef(volume);
    volumeRef.current = volume;

    const isMutedRef = useRef(isMuted);
    isMutedRef.current = isMuted;

    const repeatModeRef = useRef(repeatMode);
    repeatModeRef.current = repeatMode;

    const onTimeUpdateRef = useRef(onTimeUpdate);
    onTimeUpdateRef.current = onTimeUpdate;

    const onTrackEndedRef = useRef(onTrackEnded);
    onTrackEndedRef.current = onTrackEnded;

    // Check if background audio stream is available on server (skip for YouTube Live & long Live Archives: use direct YouTube IFrame)
    useEffect(() => {
      if (isLive || isLiveArchive) {
        setEngineMode('youtube_embed');
        onEngineChange?.('youtube_embed');
        return;
      }

      let isCancelled = false;

      async function checkStreamAvailability() {
        try {
          const resp = await fetch(`/api/youtube/audio-info?v=${encodeURIComponent(youtubeId)}`);
          if (!resp.ok) throw new Error('Info fetch failed');
          const data = await resp.json();

          if (!isCancelled) {
            if (data.available) {
              setEngineMode('native_stream');
              onEngineChange?.('native_stream');
            } else {
              setEngineMode('youtube_embed');
              onEngineChange?.('youtube_embed');
            }
          }
        } catch {
          if (!isCancelled) {
            setEngineMode('youtube_embed');
            onEngineChange?.('youtube_embed');
          }
        }
      }

      checkStreamAvailability();

      return () => {
        isCancelled = true;
      };
    }, [youtubeId, isLive, isLiveArchive, onEngineChange]);

    // Handle HTML5 Audio Element playback synchronization
    useEffect(() => {
      if (engineMode !== 'native_stream') return;

      const audio = audioElementRef.current;
      if (!audio) return;

      const streamSrc = `/api/youtube/stream?v=${encodeURIComponent(youtubeId)}`;
      if (audio.src !== window.location.origin + streamSrc && !audio.src.endsWith(streamSrc)) {
        audio.src = streamSrc;
        audio.load();
      }

      audio.volume = isMuted ? 0 : volume / 100;

      if (isPlaying) {
        audio.play().catch((e) => {
          console.warn('Native audio play error, falling back to YouTube Embed:', e);
          setEngineMode('youtube_embed');
          onEngineChange?.('youtube_embed');
        });
      } else {
        audio.pause();
      }
    }, [engineMode, youtubeId, isPlaying, volume, isMuted, onEngineChange]);

    // Volume & Mute sync for HTML5 Audio
    useEffect(() => {
      if (audioElementRef.current && engineMode === 'native_stream') {
        audioElementRef.current.volume = isMuted ? 0 : Math.max(0, Math.min(1, volume / 100));
      }
    }, [volume, isMuted, engineMode]);

    // Expose unified player ref controls
    useImperativeHandle(
      ref,
      () => ({
        play: () => {
          if (engineMode === 'native_stream' && audioElementRef.current) {
            audioElementRef.current.play().catch(console.error);
          } else {
            ytPlayerRef.current?.play();
          }
        },
        pause: () => {
          if (engineMode === 'native_stream' && audioElementRef.current) {
            audioElementRef.current.pause();
          } else {
            ytPlayerRef.current?.pause();
          }
        },
        replay: () => {
          if (engineMode === 'native_stream' && audioElementRef.current) {
            audioElementRef.current.currentTime = 0;
            audioElementRef.current.play().catch(console.error);
          } else {
            ytPlayerRef.current?.replay();
          }
        },
        seekTo: (seconds: number) => {
          if (engineMode === 'native_stream' && audioElementRef.current) {
            audioElementRef.current.currentTime = seconds;
          } else {
            ytPlayerRef.current?.seekTo(seconds);
          }
        },
        setVolume: (vol: number) => {
          if (engineMode === 'native_stream' && audioElementRef.current) {
            audioElementRef.current.volume = Math.max(0, Math.min(1, vol / 100));
          } else {
            ytPlayerRef.current?.setVolume(vol);
          }
        },
        getCurrentTime: () => {
          if (engineMode === 'native_stream' && audioElementRef.current) {
            return audioElementRef.current.currentTime || 0;
          }
          return ytPlayerRef.current?.getCurrentTime() || 0;
        },
        getDuration: () => {
          if (engineMode === 'native_stream' && audioElementRef.current) {
            return audioElementRef.current.duration || 0;
          }
          return ytPlayerRef.current?.getDuration() || 0;
        },
        requestPiP: async () => {
          if (ytPlayerRef.current?.requestPiP) {
            await ytPlayerRef.current.requestPiP();
          }
        },
        engineMode,
      }),
      [engineMode]
    );

    // Native audio event handlers
    const handleNativeTimeUpdate = useCallback(() => {
      if (audioElementRef.current) {
        const cur = audioElementRef.current.currentTime || 0;
        const dur = audioElementRef.current.duration || 0;
        onTimeUpdateRef.current(cur, dur);
      }
    }, []);

    const handleNativeEnded = useCallback(() => {
      if (repeatModeRef.current === 'one') {
        if (audioElementRef.current) {
          audioElementRef.current.currentTime = 0;
          audioElementRef.current.play().catch(console.error);
        }
      } else {
        onTrackEndedRef.current();
      }
    }, []);

    const handleNativeError = useCallback(
      (e: any) => {
        console.warn('Native HTML5 stream failed, falling back to YouTube Embed:', e);
        setEngineMode('youtube_embed');
        onEngineChange?.('youtube_embed');
      },
      [onEngineChange]
    );

    return (
      <div className="relative w-full h-full">
        {/* HTML5 Native Audio Player (Provides 100% True Background Playback) */}
        <audio
          ref={audioElementRef}
          onTimeUpdate={handleNativeTimeUpdate}
          onEnded={handleNativeEnded}
          onError={handleNativeError}
          preload="auto"
          className="hidden"
        />

        {/* Embedded YouTube Player (Fallback & Video Support) */}
        <YouTubeAudioPlayer
          ref={ytPlayerRef}
          instanceId={instanceId}
          youtubeId={youtubeId}
          isLive={isLive}
          isPlaying={isPlaying && engineMode === 'youtube_embed'}
          volume={volume}
          isMuted={isMuted}
          repeatMode={repeatMode}
          onTimeUpdate={(cur, dur) => {
            if (engineMode === 'youtube_embed') {
              onTimeUpdate(cur, dur);
            }
          }}
          onTrackEnded={() => {
            if (engineMode === 'youtube_embed') {
              onTrackEnded();
            }
          }}
          onError={onError}
        />
      </div>
    );
  }
)
);
