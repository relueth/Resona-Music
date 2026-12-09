import { SyncedLyricLine } from '../types/music';

/**
 * Parse WebVTT or SRT formatted subtitles into SyncedLyricLine[]
 */
export function parseVttOrSrt(text: string): SyncedLyricLine[] {
  const lines = text.split(/\r?\n/);
  const result: SyncedLyricLine[] = [];
  const timeRegex = /(?:(\d{2}):)?(\d{2}):(\d{2})[,.](\d{3})\s*-->\s*(?:(\d{2}):)?(\d{2}):(\d{2})[,.](\d{3})/;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const match = line.match(timeRegex);
    if (match) {
      const hours = parseInt(match[1] || '0', 10);
      const minutes = parseInt(match[2], 10);
      const seconds = parseInt(match[3], 10);
      const ms = parseInt(match[4], 10);
      const totalSeconds = hours * 3600 + minutes * 60 + seconds + ms / 1000;

      // The next lines until empty line are the text
      let textContent = '';
      let j = i + 1;
      while (j < lines.length && lines[j].trim() !== '') {
        // Strip HTML tags like <c.color> or <b>
        const clean = lines[j].replace(/<[^>]+>/g, '').trim();
        textContent += (textContent ? ' ' : '') + clean;
        j++;
      }
      if (textContent) {
        result.push({
          time: totalSeconds,
          text: textContent,
        });
      }
      i = j;
    }
  }

  return result;
}

/**
 * Parse LRC format lyrics [mm:ss.xx] Lyrics
 */
export function parseLrc(lrcText: string): SyncedLyricLine[] {
  const lines = lrcText.split(/\r?\n/);
  const result: SyncedLyricLine[] = [];
  const lrcRegex = /\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\](.*)/;

  for (const line of lines) {
    const match = line.match(lrcRegex);
    if (match) {
      const minutes = parseInt(match[1], 10);
      const seconds = parseInt(match[2], 10);
      const frac = match[3] ? parseFloat('0.' + match[3]) : 0;
      const time = minutes * 60 + seconds + frac;
      const text = match[4].trim();
      if (text) {
        result.push({ time, text });
      }
    }
  }

  return result.sort((a, b) => a.time - b.time);
}

/**
 * Find the currently active lyric line index for given playback seconds
 */
export function findActiveLyricIndex(lyrics: SyncedLyricLine[] | undefined, currentTime: number): number {
  if (!lyrics || lyrics.length === 0) return -1;
  
  for (let i = lyrics.length - 1; i >= 0; i--) {
    if (currentTime >= lyrics[i].time - 0.2) {
      return i;
    }
  }
  return 0;
}

/**
 * Attempt to extract YouTube timed text / captions for a video ID
 * Uses YouTube caption track endpoints or generates synchronized text
 */
export async function fetchYouTubeCaptions(videoId: string): Promise<SyncedLyricLine[] | null> {
  try {
    // Check if we can fetch caption track list via public player api proxy
    const response = await fetch(`https://pipedapi.kavin.rocks/streams/${videoId}`, {
      signal: AbortSignal.timeout(3500),
    });
    if (response.ok) {
      const data = await response.json();
      if (data.subtitles && data.subtitles.length > 0) {
        // Prefer Japanese (ja) or English (en)
        const sub =
          data.subtitles.find((s: { code: string }) => s.code.startsWith('ja')) ||
          data.subtitles.find((s: { code: string }) => s.code.startsWith('en')) ||
          data.subtitles[0];

        if (sub?.url) {
          const subResp = await fetch(sub.url, { signal: AbortSignal.timeout(3000) });
          if (subResp.ok) {
            const vttText = await subResp.text();
            const parsed = parseVttOrSrt(vttText);
            if (parsed.length > 0) return parsed;
          }
        }
      }
    }
  } catch {
    // Piped or network fallback
  }

  return null;
}
