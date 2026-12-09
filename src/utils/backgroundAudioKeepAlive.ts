/**
 * Background Audio Keep-Alive Service for Mobile and Desktop Web
 * 
 * Mobile browsers (Chrome on Android, iOS Safari) aggressively suspend
 * background JavaScript execution and iframes when screen is locked or tab is switched,
 * UNLESS an active HTML5 Audio element is playing sound.
 * 
 * This service maintains an inaudible HTML5 audio loop while playback is active,
 * signaling the OS to keep the audio process, MediaSession, and background network alive.
 */

// Generate a valid 1-second silent WAV data URL programmatically to guarantee 100% browser codec compatibility
function createSilentWavDataUrl(): string {
  const sampleRate = 44100;
  const numChannels = 1;
  const bitsPerSample = 16;
  const numFrames = sampleRate; // 1 second
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = numFrames * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  // RIFF identifier
  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  // Silent samples (all zeroes) are already initialized

  const bytes = new Uint8Array(buffer);
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return 'data:audio/wav;base64,' + btoa(binary);
}

let silentAudioInstance: HTMLAudioElement | null = null;
let audioContextInstance: AudioContext | null = null;
let keepAliveOscillator: OscillatorNode | null = null;
let wakeLockSentinel: any = null;

export function startBackgroundAudioKeepAlive(): void {
  if (typeof window === 'undefined') return;

  try {
    if (!silentAudioInstance) {
      const wavUrl = createSilentWavDataUrl();
      silentAudioInstance = new Audio(wavUrl);
      silentAudioInstance.loop = true;
      silentAudioInstance.volume = 0.01; // virtually inaudible
    }

    const playPromise = silentAudioInstance.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Autoplay may be restricted until first user interaction
      });
    }

    // Activate Web Audio API pipeline for resilient keep-alive
    if (!audioContextInstance) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        audioContextInstance = new AudioContextClass();
        const gainNode = audioContextInstance.createGain();
        gainNode.gain.value = 0.00001; // sub-threshold
        gainNode.connect(audioContextInstance.destination);

        keepAliveOscillator = audioContextInstance.createOscillator();
        keepAliveOscillator.frequency.value = 20; // 20Hz sub-audible
        keepAliveOscillator.connect(gainNode);
        keepAliveOscillator.start();
      }
    } else if (audioContextInstance.state === 'suspended') {
      audioContextInstance.resume();
    }
  } catch (err) {
    console.warn('Background keep-alive warning:', err);
  }
}

export function stopBackgroundAudioKeepAlive(): void {
  if (typeof window === 'undefined') return;

  try {
    if (silentAudioInstance) {
      silentAudioInstance.pause();
    }
    if (audioContextInstance && audioContextInstance.state === 'running') {
      audioContextInstance.suspend();
    }
  } catch (err) {
    console.warn('Stop keep-alive warning:', err);
  }
}

/**
 * Screen Wake Lock API helper to keep display on and avoid device suspension
 */
export async function requestWakeLock(): Promise<boolean> {
  if (typeof window === 'undefined' || !('wakeLock' in navigator)) return false;
  try {
    wakeLockSentinel = await (navigator as any).wakeLock.request('screen');
    wakeLockSentinel.addEventListener('release', () => {
      wakeLockSentinel = null;
    });
    return true;
  } catch {
    return false;
  }
}

export function releaseWakeLock(): void {
  if (wakeLockSentinel) {
    try {
      wakeLockSentinel.release();
    } catch {}
    wakeLockSentinel = null;
  }
}
