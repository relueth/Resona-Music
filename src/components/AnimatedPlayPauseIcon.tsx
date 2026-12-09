import React from 'react';

interface AnimatedPlayPauseIconProps {
  isPlaying: boolean;
  className?: string;
  playOffsetClass?: string;
}

const PLAY_LEFT_PATH = 'M 8 5 L 13.6 8.56 L 13.6 15.44 L 8 19 Z';
const PLAY_RIGHT_PATH = 'M 13.2 8.31 L 19 12 L 19 12 L 13.2 15.69 Z';

const PAUSE_LEFT_PATH = 'M 6 5 L 10 5 L 10 19 L 6 19 Z';
const PAUSE_RIGHT_PATH = 'M 14 5 L 18 5 L 18 19 L 14 19 Z';

/**
 * Authentic YouTube / YouTube Music 2-polygon SVG path morph between Play (▶) and Pause (❚❚).
 * Zero rotation, zero opacity flicker, GPU-friendly CSS path interpolation.
 */
export const AnimatedPlayPauseIcon: React.FC<AnimatedPlayPauseIconProps> = React.memo(
  ({ isPlaying, className = 'w-6 h-6' }) => {
    const leftD = isPlaying ? PAUSE_LEFT_PATH : PLAY_LEFT_PATH;
    const rightD = isPlaying ? PAUSE_RIGHT_PATH : PLAY_RIGHT_PATH;

    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <path
          d={leftD}
          className="ytm-morph-path"
          style={{ d: `path("${leftD}")` } as React.CSSProperties}
        />
        <path
          d={rightD}
          className="ytm-morph-path"
          style={{ d: `path("${rightD}")` } as React.CSSProperties}
        />
      </svg>
    );
  }
);

AnimatedPlayPauseIcon.displayName = 'AnimatedPlayPauseIcon';
