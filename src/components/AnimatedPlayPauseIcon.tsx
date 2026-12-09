import React from 'react';
import { Play, Pause } from 'lucide-react';

interface AnimatedPlayPauseIconProps {
  isPlaying: boolean;
  className?: string;
  playOffsetClass?: string;
}

/**
 * YouTube Music-inspired GPU-composited Play/Pause morphing icon.
 * Keeps both SVG icons mounted and cross-fades + scales/rotates via transform & opacity only.
 */
export const AnimatedPlayPauseIcon: React.FC<AnimatedPlayPauseIconProps> = React.memo(
  ({ isPlaying, className = 'w-6 h-6', playOffsetClass = 'translate-x-[1px]' }) => {
    return (
      <span className={`relative inline-flex items-center justify-center shrink-0 ${className}`}>
        <Pause
          className={`w-full h-full fill-current transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isPlaying ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-50 rotate-90 pointer-events-none'
          }`}
          aria-hidden="true"
        />
        <Play
          className={`w-full h-full fill-current absolute inset-0 transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${playOffsetClass} ${
            !isPlaying ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-50 -rotate-90 pointer-events-none'
          }`}
          aria-hidden="true"
        />
      </span>
    );
  }
);

AnimatedPlayPauseIcon.displayName = 'AnimatedPlayPauseIcon';
