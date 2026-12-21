/**
 * Hybrid Text-To-Speech Narration Controller
 * Uses Android native TextToSpeech inside the APK (with native Japanese voice selection)
 * and Web SpeechSynthesis API on desktop/mobile browsers.
 * Formats web-novel text (Narou/Kakuyomu) so symbols, dividers, brackets, and inline ruby sound natural.
 */

export interface TtsVoiceOption {
  name: string;
  voiceURI: string;
  lang: string;
}

/**
 * Clean web-novel prose for natural Japanese TTS pronunciation:
 * - Converts Narou/Kakuyomu/AlphaPolis/Everystar inline ruby (`｜漢字《かんじ》` / `漢字《かんじ》`) to its reading.
 * - Drops purely decorative divider lines (`――――`, `＊＊＊＊`, `＝＝＝＝`, etc.).
 * - Prevents Android/Web TTS from reading punctuation/symbols literally ("感嘆符", "疑問符", "三点リーダー", "中黒", "ダッシュ", "かぎかっこ", "おんぷ", etc.).
 */
export function formatTextForSpeech(raw: string): string {
  if (!raw) return '';
  let text = raw.replace(/\r?\n/g, ' ').trim();
  if (!text) return '';

  // 1. Convert inline ruby notation to reading: ｜漢字《ふりがな》 or 漢字《ふりがな》
  text = text.replace(/[|｜]([^|｜《》\s]{1,20})《([^《》]{1,30})》/g, '$2');
  text = text.replace(/([一-龥々ヶ]{1,12})《([ぁ-んァ-ヶー]{1,24})》/g, '$2');

  // 2. Skip purely decorative divider / scene-break lines
  const strippedCheck = text.replace(
    /[\s　\-―─━—–＝=＊*・…‥\.。、,!！?？‼⁉⁈⁇~～〜☆★◇◆□■△▲▽▼○●◎※†‡§¶\/／\\＼|｜_＿#＃@＠♪♫♬♩♡♥❤「」『』【】《》〈〉≪≫（）()［］\[\]〔〕｛｝{}<>＜＞“”‘’〝〟"':：;；]+/g,
    ''
  );
  if (!strippedCheck) {
    return '';
  }

  // 3. Wave / tilde handling: "1〜5" -> "1から5", kana + "〜" -> "ー", others -> pause
  text = text.replace(/([0-9０-９])[\s]*[~～〜]+[\s]*([0-9０-９])/g, '$1から$2');
  text = text.replace(/([ぁ-んァ-ヶー])[~～〜]+/g, '$1ー');
  text = text.replace(/[~～〜]+/g, '、');

  // 4. Turn ellipses, dashes, and repeated dots into natural short pauses (never read as "三点リーダー" / "ダッシュ")
  text = text.replace(/[…‥]+/g, '、');
  text = text.replace(/[―─━—–]+/g, '、');
  text = text.replace(/\.{2,}/g, '、');
  text = text.replace(/-{2,}/g, '、');
  // Single hyphen not between numbers/alphanumerics -> pause
  text = text.replace(/(?<![0-9A-Za-z])-(?![0-9A-Za-z])/g, '、');

  // 5. Nakaguro ("・"): replace with a gentle space so foreign names ("ダリオ・ヴァルツ") sound natural without saying "なかぐろ"
  text = text.replace(/・+/g, ' ');

  // 6. Exclamation & question marks (including Unicode ‼ ⁉ ⁈ ⁇): replace with natural sentence stop "。"
  // so Android/Web TTS never reads "感嘆符" / "疑問符" / "びっくりマーク"
  text = text.replace(/[！!‼⁉⁈？?⁇‽]+/g, '。');

  // 7. Colon / semicolon / slash (preserve time like "12:30")
  text = text.replace(/(?<![0-9]):(?![0-9])/g, '、');
  text = text.replace(/[：；;／/]/g, '、');

  // 8. Strip brackets, quotes, decorative symbols, arrows, musical notes, hearts, and emojis
  text = text.replace(/[「」『』【】《》〈〉≪≫（）()［］\[\]〔〕｛｝{}<>＜＞“”‘’〝〟"']/g, ' ');
  text = text.replace(/[☆★◇◆□■△▲▽▼○●◎※†‡§¶＊*＝=＃#＠@｜|＿_＼\\^＾`´¨♪♫♬♩♡♥❤❥❣→←↑↓⇒⇐⇑⇓⇔↔]/g, '');
  text = text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '');

  // 9. Collapse repeated or mixed punctuation ("、。" -> "。", "。。" -> "。", "、、" -> "、")
  text = text.replace(/[、,\s]*。[、。,\s]*/g, '。');
  text = text.replace(/[、,]{2,}/g, '、');
  text = text.replace(/\s{2,}/g, ' ').trim();
  text = text.replace(/^[、。,\s]+/, '').replace(/[、,\s]+$/, '').trim();

  // If only punctuation remains, skip line cleanly
  if (!text.replace(/[。、\s]/g, '')) {
    return '';
  }

  return text;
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
    if (typeof window === 'undefined') return [];

    // 1. Android Native TTS Japanese voices
    try {
      const n = (window as any).ResonaNative;
      if (n && typeof n.getNativeTtsVoices === 'function') {
        const raw = n.getNativeTtsVoices();
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((v: any) => ({
            name: String(v.name || v.voiceURI || '日本語音声'),
            voiceURI: String(v.voiceURI || ''),
            lang: String(v.lang || 'ja-JP'),
          }));
        }
      }
    } catch {}

    // 2. Web SpeechSynthesis Japanese voices
    if (!('speechSynthesis' in window)) return [];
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
      volume?: number;
      voiceURI?: string;
      onEnd?: () => void;
    } = {}
  ) {
    this.stop();
    const token = this.activeSessionToken;
    const cleanText = formatTextForSpeech(text);
    const rate = options.rate ?? 1.0;
    const pitch = options.pitch ?? 1.0;
    const volume = Math.max(0, Math.min(1, options.volume ?? 1.0));
    const voiceURI = options.voiceURI || '';
    this.onFinishCallback = options.onEnd || null;

    // Empty or decorative-only divider line: pause naturally and advance
    if (!cleanText) {
      this.nativeKeepaliveTimer = window.setTimeout(() => {
        if (this.activeSessionToken === token) {
          this.onFinishCallback?.();
        }
      }, 220);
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
        const native = (window as any).ResonaNative;
        if (typeof native.speakNovelTextWithVoiceAndVolume === 'function') {
          native.speakNovelTextWithVoiceAndVolume(cleanText, rate, pitch, volume, voiceURI, utteranceId);
        } else if (typeof native.speakNovelTextWithVoice === 'function') {
          native.speakNovelTextWithVoice(cleanText, rate, pitch, voiceURI, utteranceId);
        } else {
          native.speakNovelText(cleanText, rate, pitch, utteranceId);
        }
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
        utter.volume = volume;

        if (voiceURI) {
          const matched = window.speechSynthesis
            .getVoices()
            .find((v) => v.voiceURI === voiceURI);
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
