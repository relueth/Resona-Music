/**
 * Hybrid Text-To-Speech Narration Controller
 * Uses Android native TextToSpeech inside the APK (works when Web Speech API is unavailable)
 * and Web SpeechSynthesis API on desktop/mobile browsers.
 * Designed to play smoothly alongside background music without stealing audio focus.
 */

export interface TtsVoiceOption {
  name: string;
  voiceURI: string;
  lang: string;
}

class NovelTtsController {
  private activeSessionToken = 0;
  private onFinishCallback: (() => void) | null = null;
  private nativeKeepaliveTimer: number | null = null;

  isNativeAvailable(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      const n = (window as any).ResonaNative;
      return Boolean(n && typeof n.isNativeTtsAvailable === 'function' && n.isNativeTtsAvailable());
    } catch {
      return false;
    }
  }

  isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return this.isNativeAvailable() || 'speechSynthesis' in window;
  }

  getJapaneseVoices(): TtsVoiceOption[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    try {
      const voices = window.speechSynthesis.getVoices();
      const jp = voices.filter((v) => v.lang.toLowerCase().startsWith('ja'));
      const list = jp.length > 0 ? jp : voices.slice(0, 8);
      return list.map((v) => ({
        name: v.name,
        voiceURI: v.voiceURI,
        lang: v.lang,
      }));
    } catch {
      return [];
    }
  }

  stop() {
    this.activeSessionToken++;
    this.onFinishCallback = null;
    if (this.nativeKeepaliveTimer !== null) {
      clearTimeout(this.nativeKeepaliveTimer);
      this.nativeKeepaliveTimer = null;
    }
    if (typeof window !== 'undefined') {
      try {
        delete (window as any).onResonaTtsDone;
      } catch {}
      try {
        if ((window as any).ResonaNative?.stopNovelSpeech) {
          (window as any).ResonaNative.stopNovelSpeech();
        }
      } catch {}
      if ('speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {}
      }
    }
  }

  speak(
    text: string,
    options: {
      rate?: number;
      pitch?: number;
      voiceURI?: string;
      onEnd?: () => void;
    } = {}
  ) {
    this.stop();
    const token = this.activeSessionToken;
    const cleanText = (text || '').trim();
    const rate = options.rate ?? 1.0;
    const pitch = options.pitch ?? 1.0;
    this.onFinishCallback = options.onEnd || null;

    if (!cleanText) {
      setTimeout(() => {
        if (this.activeSessionToken === token) {
          this.onFinishCallback?.();
        }
      }, 150);
      return;
    }

    // 1. Android Native TextToSpeech path
    if (this.isNativeAvailable()) {
      const utteranceId = `tts_${token}_${Date.now()}`;
      (window as any).onResonaTtsDone = (doneId: string) => {
        if (doneId === utteranceId && this.activeSessionToken === token) {
          this.onFinishCallback?.();
        }
      };
      try {
        (window as any).ResonaNative.speakNovelText(cleanText, rate, pitch, utteranceId);
        return;
      } catch {}
    }

    // 2. Web SpeechSynthesis path
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const utter = new SpeechSynthesisUtterance(cleanText);
        utter.lang = 'ja-JP';
        utter.rate = Math.max(0.5, Math.min(2.5, rate));
        utter.pitch = Math.max(0.5, Math.min(2.0, pitch));

        if (options.voiceURI) {
          const matched = window.speechSynthesis
            .getVoices()
            .find((v) => v.voiceURI === options.voiceURI);
          if (matched) utter.voice = matched;
        } else {
          const jp = window.speechSynthesis
            .getVoices()
            .find((v) => v.lang.toLowerCase().startsWith('ja'));
          if (jp) utter.voice = jp;
        }

        utter.onend = () => {
          if (this.activeSessionToken === token) {
            this.onFinishCallback?.();
          }
        };
        utter.onerror = () => {
          if (this.activeSessionToken === token) {
            // Advance gracefully rather than freezing
            setTimeout(() => {
              if (this.activeSessionToken === token) {
                this.onFinishCallback?.();
              }
            }, 300);
          }
        };

        window.speechSynthesis.speak(utter);
        return;
      } catch {}
    }

    // 3. Timed reading fallback if neither TTS engine is supported
    const estimatedMs = Math.max(1200, Math.min(9000, Math.round((cleanText.length * 140) / rate)));
    this.nativeKeepaliveTimer = window.setTimeout(() => {
      if (this.activeSessionToken === token) {
        this.onFinishCallback?.();
      }
    }, estimatedMs);
  }
}

export const novelTts = new NovelTtsController();
