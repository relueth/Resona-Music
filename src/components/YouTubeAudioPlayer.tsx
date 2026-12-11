import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';

// Declarations for YouTube IFrame API
declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

export interface YouTubePlayerRef {
  play: () => void;
  pause: () => void;
  replay: () => void;
  seekTo: (seconds: number) => void;
  setVolume: (volume: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  requestPiP?: () => Promise<void>;
}

interface YouTubeAudioPlayerProps {
  instanceId?: string;
  youtubeId: string;
  isLive?: boolean;
  isPlaying: boolean;
  volume: number;
  isMuted: boolean;
  repeatMode: 'off' | 'all' | 'one';
  onTimeUpdate: (currentTime: number, duration: number) => void;
  onTrackEnded: () => void;
  onPlayerReady?: () => void;
  onError?: (err: any) => void;
}

const ytReadyListeners = new Set<() => void>();
let ytHookInstalled = false;

function registerYtReady(cb: () => void): () => void {
  if (typeof window !== 'undefined' && window.YT && window.YT.Player) {
    cb();
    return () => {};
  }
  ytReadyListeners.add(cb);
  if (typeof window !== 'undefined' && !ytHookInstalled) {
    ytHookInstalled = true;
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prev === 'function') prev();
      ytReadyListeners.forEach((fn) => {
        try {
          fn();
        } catch {}
      });
      ytReadyListeners.clear();
    };
  }
  return () => {
    ytReadyListeners.delete(cb);
  };
}

export const YouTubeAudioPlayer = forwardRef<YouTubePlayerRef, YouTubeAudioPlayerProps>(
  (
    {
      instanceId = 'main',
      youtubeId,
      isLive = false,
      isPlaying,
      volume,
      isMuted,
      repeatMode: _repeatMode,
      onTimeUpdate,
      onTrackEnded,
      onPlayerReady,
      onError,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const playerRef = useRef<any>(null);
    const intervalRef = useRef<number | null>(null);
    const isReadyRef = useRef<boolean>(false);
    const hasTriggeredEndRef = useRef<boolean>(false);
    const isPlayingRef = useRef<boolean>(isPlaying);
    isPlayingRef.current = isPlaying;

    const isLiveRef = useRef<boolean>(isLive);
    isLiveRef.current = isLive;

    const volumeRef = useRef<number>(volume);
    volumeRef.current = volume;

    const isMutedRef = useRef<boolean>(isMuted);
    isMutedRef.current = isMuted;

    const youtubeIdRef = useRef(youtubeId);
    youtubeIdRef.current = youtubeId;

    // Keep fresh references to callbacks to eliminate stale closures
    const onTrackEndedRef = useRef(onTrackEnded);
    onTrackEndedRef.current = onTrackEnded;

    const onTimeUpdateRef = useRef(onTimeUpdate);
    onTimeUpdateRef.current = onTimeUpdate;

    const onErrorRef = useRef(onError);
    onErrorRef.current = onError;

    // Guaranteed replay handler for single-track repeat & loop-around
    const triggerReplay = () => {
      if (!playerRef.current) return;
      try {
        // Step 1: Explicit seek to 0 with allowSeekAhead = true
        if (typeof playerRef.current.seekTo === 'function') {
          playerRef.current.seekTo(0, true);
        }
        // Step 2: Ensure playback state is requested
        if (typeof playerRef.current.playVideo === 'function') {
          playerRef.current.playVideo();
        }

        // Step 3: Verification fallback after 250ms
        // If the player remains ended (0) or paused (2) or cued (5), reload fresh from 0s
        setTimeout(() => {
          try {
            if (!playerRef.current) return;
            const state = typeof playerRef.current.getPlayerState === 'function' ? playerRef.current.getPlayerState() : -1;
            // 0 = ENDED, 2 = PAUSED, -1 = UNSTARTED, 5 = CUED
            if (state === 0 || state === 2 || state === -1 || state === 5) {
              if (typeof playerRef.current.loadVideoById === 'function') {
                playerRef.current.loadVideoById({
                  videoId: youtubeIdRef.current,
                  startSeconds: 0,
                  suggestedQuality: 'hd1080',
                });
              } else {
                playerRef.current.seekTo(0, true);
                playerRef.current.playVideo();
              }
            }
          } catch (e) {
            console.warn('Replay fallback check error:', e);
          }
        }, 250);
      } catch (e) {
        console.error('Replay error:', e);
      }
    };

    // Expose imperative player controls
    useImperativeHandle(ref, () => ({
      play: () => {
        if (playerRef.current?.playVideo) {
          playerRef.current.playVideo();
        }
      },
      pause: () => {
        if (playerRef.current?.pauseVideo) {
          playerRef.current.pauseVideo();
        }
      },
      replay: () => {
        triggerReplay();
      },
      seekTo: (seconds: number) => {
        if (playerRef.current?.seekTo) {
          playerRef.current.seekTo(seconds, true);
        }
      },
      setVolume: (vol: number) => {
        if (playerRef.current?.setVolume) {
          playerRef.current.setVolume(vol);
        }
      },
      getCurrentTime: () => {
        return playerRef.current?.getCurrentTime ? playerRef.current.getCurrentTime() : 0;
      },
      getDuration: () => {
        return playerRef.current?.getDuration ? playerRef.current.getDuration() : 0;
      },
      requestPiP: async () => {
        // Try Document Picture-in-Picture API if available
        if ('documentPictureInPicture' in window) {
          try {
            const pipWindow = await (window as any).documentPictureInPicture.requestWindow({
              width: 380,
              height: 240,
            });
            // Copy stylesheets to PiP window
            document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
              pipWindow.document.head.appendChild(node.cloneNode(true));
            });
            const pipContainer = pipWindow.document.createElement('div');
            pipContainer.className = 'w-full h-full flex items-center justify-center bg-black text-white p-4 font-sans';
            pipContainer.innerHTML = `
              <div style="text-align: center; color: white; font-family: sans-serif;">
                <p style="font-size: 14px; font-weight: bold; margin-bottom: 4px;">Resona バックグラウンド再生中</p>
                <p style="font-size: 11px; color: #a1a1aa;">このウィンドウを開いたまま他の作業が可能です</p>
              </div>
            `;
            pipWindow.document.body.appendChild(pipContainer);
          } catch (e) {
            console.warn('Document PiP error:', e);
          }
        }
      },
    }));

    // Reset end trigger flag only when track changes
    useEffect(() => {
      hasTriggeredEndRef.current = false;
    }, [youtubeId]);

    // Initialize or load YouTube Player
    useEffect(() => {
      let isSubscribed = true;

      const initPlayer = () => {
        if (!window.YT || !window.YT.Player || !containerRef.current) return;

        // If player already exists, load the new video
        if (playerRef.current) {
          try {
            hasTriggeredEndRef.current = false;
            if (isLiveRef.current) {
              // Live streams work best with plain videoId (no startSeconds / hd1080 lock)
              playerRef.current.loadVideoById(youtubeId);
            } else {
              playerRef.current.loadVideoById({
                videoId: youtubeId,
                suggestedQuality: 'hd1080',
              });
            }
            if (isMutedRef.current) {
              playerRef.current.mute?.();
            } else {
              playerRef.current.unMute?.();
              playerRef.current.setVolume?.(volumeRef.current);
            }
            if (isPlayingRef.current) {
              playerRef.current.playVideo();
            }
          } catch (e) {
            console.error('Error switching video:', e);
          }
          return;
        }

        // Create unique player container element per instanceId (supports simultaneous dual playback)
        const domId = `resona-yt-player-${instanceId}`;
        const iframeDiv = document.createElement('div');
        iframeDiv.id = domId;
        containerRef.current.innerHTML = '';
        containerRef.current.appendChild(iframeDiv);

        playerRef.current = new window.YT.Player(domId, {
          height: '100%',
          width: '100%',
          videoId: youtubeId,
          playerVars: {
            autoplay: isPlaying ? 1 : 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3, // Disable annotations
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            origin:
              window.location.origin &&
              window.location.origin !== 'null' &&
              !window.location.origin.startsWith('file:')
                ? window.location.origin
                : 'https://www.youtube.com',
            host: 'https://www.youtube.com',
            enablejsapi: 1,
          },
          events: {
            onReady: (event: any) => {
              if (!isSubscribed) return;
              isReadyRef.current = true;
              if (isMutedRef.current) {
                event.target.mute?.();
              } else {
                event.target.unMute?.();
                event.target.setVolume?.(volumeRef.current);
              }
              if (!isLiveRef.current) {
                try {
                  event.target.setPlaybackQuality('hd1080');
                } catch {}
              }
              if (isPlayingRef.current) {
                event.target.playVideo();
              }
              onPlayerReady?.();
            },
            onStateChange: (event: any) => {
              if (!isSubscribed) return;
              // YT.PlayerState: -1 (unstarted), 0 (ended), 1 (playing), 2 (paused), 3 (buffering), 5 (video cued)
              if (event.data === 0) {
                // Video ended - strictly trigger once
                if (!hasTriggeredEndRef.current) {
                  hasTriggeredEndRef.current = true;
                  onTrackEndedRef.current();
                }
              } else if (event.data === 1) {
                // Ensure audio is unmuted & at target volume when live/VOD playback actually begins
                try {
                  if (isMutedRef.current) {
                    event.target.mute?.();
                  } else {
                    event.target.unMute?.();
                    event.target.setVolume?.(volumeRef.current);
                  }
                } catch {}
              } else if ((event.data === 3 || event.data === -1) && isLiveRef.current && isPlayingRef.current) {
                try {
                  event.target.playVideo?.();
                } catch {}
              }
            },
            onError: (event: any) => {
              console.warn('YouTube playback error code:', event.data);
              onErrorRef.current?.(event.data);
            },
          },
        });
      };

      const unregister = registerYtReady(initPlayer);

      return () => {
        isSubscribed = false;
        unregister();
      };
    }, [youtubeId, instanceId]);

    // Handle Play / Pause sync
    useEffect(() => {
      if (!isReadyRef.current || !playerRef.current) return;
      try {
        if (isPlaying) {
          if (isMutedRef.current) {
            playerRef.current.mute?.();
          } else {
            playerRef.current.unMute?.();
            playerRef.current.setVolume?.(volumeRef.current);
          }
          playerRef.current.playVideo();
        } else {
          playerRef.current.pauseVideo();
        }
      } catch (err) {
        console.error('Play/Pause toggle failed', err);
      }
    }, [isPlaying]);

    // Handle Volume & Mute sync
    useEffect(() => {
      if (!isReadyRef.current || !playerRef.current) return;
      try {
        if (isMuted) {
          playerRef.current.mute();
        } else {
          playerRef.current.unMute();
          playerRef.current.setVolume(volume);
        }
      } catch (err) {
        console.error('Volume sync error', err);
      }
    }, [volume, isMuted]);

    // Lightweight time update loop (500ms only when actively playing; 0 work when paused)
    useEffect(() => {
      if (!isPlaying) return;
      intervalRef.current = window.setInterval(() => {
        if (!playerRef.current || !isReadyRef.current || !isPlayingRef.current) return;
        try {
          const current = playerRef.current.getCurrentTime ? playerRef.current.getCurrentTime() : 0;
          const dur = playerRef.current.getDuration ? playerRef.current.getDuration() : 0;
          if (dur > 0) {
            onTimeUpdateRef.current(current, dur);

            // Once track has progressed back towards beginning or mid-song, clear the ended latch
            if (current < dur - 2.5) {
              hasTriggeredEndRef.current = false;
            }

            // Fallback detector: Never trigger end-of-track by live edge proximity on YouTube Live streams!
            // On live streams, getCurrentTime() continuously equals getDuration() (the live edge).
            if (!isLiveRef.current && dur > 3 && current >= dur - 0.45 && !hasTriggeredEndRef.current && isPlayingRef.current) {
              hasTriggeredEndRef.current = true;
              onTrackEndedRef.current();
            }
          }
        } catch {}
      }, 500);

      return () => {
        if (intervalRef.current !== null) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      };
    }, [isPlaying]);

    // Tab visibility listener: when tab regains focus or visibility, ensure audio is playing if state is active
    useEffect(() => {
      const handleVisibilityChange = () => {
        if (!document.hidden && isPlayingRef.current && playerRef.current) {
          try {
            const st = playerRef.current.getPlayerState ? playerRef.current.getPlayerState() : -1;
            if (st !== 1) {
              playerRef.current.playVideo();
            }
          } catch {}
        }
      };
      document.addEventListener('visibilitychange', handleVisibilityChange);
      return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, []);

    // Destroy on unmount
    useEffect(() => {
      return () => {
        if (playerRef.current?.destroy) {
          try {
            playerRef.current.destroy();
          } catch {}
          playerRef.current = null;
        }
      };
    }, []);

    return (
      <div className="relative w-full h-full bg-black overflow-hidden pointer-events-none">
        <div ref={containerRef} className="w-full h-full pointer-events-none" />
      </div>
    );
  }
);
