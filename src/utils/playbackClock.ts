import { useSyncExternalStore } from 'react';

interface ClockSnapshot {
  currentTime: number;
  duration: number;
}

class PlaybackClockStore {
  private main: ClockSnapshot = { currentTime: 0, duration: 0 };
  private sub: ClockSnapshot = { currentTime: 0, duration: 0 };
  private mainListeners = new Set<() => void>();
  private subListeners = new Set<() => void>();

  getMainSnapshot = (): ClockSnapshot => this.main;
  getSubSnapshot = (): ClockSnapshot => this.sub;

  subscribeMain = (listener: () => void): (() => void) => {
    this.mainListeners.add(listener);
    return () => this.mainListeners.delete(listener);
  };

  subscribeSub = (listener: () => void): (() => void) => {
    this.subListeners.add(listener);
    return () => this.subListeners.delete(listener);
  };

  updateMain(currentTime: number, duration: number) {
    const roundedCur = Math.floor(currentTime);
    const roundedDur = duration > 0 ? Math.floor(duration) : this.main.duration;
    if (
      roundedCur === Math.floor(this.main.currentTime) &&
      roundedDur === Math.floor(this.main.duration)
    ) {
      return;
    }
    this.main = {
      currentTime,
      duration: duration > 0 ? duration : this.main.duration,
    };
    this.mainListeners.forEach((l) => l());
  }

  resetMain(duration = 0) {
    this.main = { currentTime: 0, duration };
    this.mainListeners.forEach((l) => l());
  }

  updateSub(currentTime: number, duration: number) {
    const roundedCur = Math.floor(currentTime);
    const roundedDur = duration > 0 ? Math.floor(duration) : this.sub.duration;
    if (
      roundedCur === Math.floor(this.sub.currentTime) &&
      roundedDur === Math.floor(this.sub.duration)
    ) {
      return;
    }
    this.sub = {
      currentTime,
      duration: duration > 0 ? duration : this.sub.duration,
    };
    this.subListeners.forEach((l) => l());
  }

  resetSub(duration = 0) {
    this.sub = { currentTime: 0, duration };
    this.subListeners.forEach((l) => l());
  }
}

export const playbackClock = new PlaybackClockStore();

export function useMainPlaybackClock(): ClockSnapshot {
  return useSyncExternalStore(
    playbackClock.subscribeMain,
    playbackClock.getMainSnapshot,
    playbackClock.getMainSnapshot
  );
}

export function useSubPlaybackClock(): ClockSnapshot {
  return useSyncExternalStore(
    playbackClock.subscribeSub,
    playbackClock.getSubSnapshot,
    playbackClock.getSubSnapshot
  );
}
