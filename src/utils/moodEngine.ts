import { MoodId, MoodOption, MoodLearningRecord, Track } from '../types/music';

export const MOOD_DEFINITIONS: MoodOption[] = [
  {
    id: 'chill',
    label: '深夜のチル',
    tagline: '穏やかなビートと夜の静けさ',
    color: 'from-indigo-600/30 to-violet-900/30',
    secondaryColor: 'text-indigo-400',
    accentHex: '#818cf8',
    iconName: 'Moon',
  },
  {
    id: 'focus',
    label: '集中・作業',
    tagline: '余計な思考を遮るリズム',
    color: 'from-emerald-600/30 to-teal-900/30',
    secondaryColor: 'text-emerald-400',
    accentHex: '#34d399',
    iconName: 'Brain',
  },
  {
    id: 'motivate',
    label: '元気・モチベUP',
    tagline: 'テンションを押し上げる疾走感',
    color: 'from-amber-600/30 to-orange-900/30',
    secondaryColor: 'text-amber-400',
    accentHex: '#fbbf24',
    iconName: 'Flame',
  },
  {
    id: 'emotional',
    label: '切ない・エモい',
    tagline: '心に沁みるメロディと歌詞',
    color: 'from-rose-600/30 to-purple-900/30',
    secondaryColor: 'text-rose-400',
    accentHex: '#fb7185',
    iconName: 'HeartHandshake',
  },
  {
    id: 'drive',
    label: 'ドライブ・爽快',
    tagline: '風を感じるグルーヴとリズム',
    color: 'from-cyan-600/30 to-blue-900/30',
    secondaryColor: 'text-cyan-400',
    accentHex: '#38bdf8',
    iconName: 'Car',
  },
  {
    id: 'sleep',
    label: '睡眠・安眠',
    tagline: '深く眠るための心地よい調べ',
    color: 'from-slate-700/30 to-zinc-900/30',
    secondaryColor: 'text-slate-400',
    accentHex: '#94a3b8',
    iconName: 'CloudMoon',
  },
  {
    id: 'party',
    label: 'ハイテンション',
    tagline: '弾けるサウンドで熱狂',
    color: 'from-fuchsia-600/30 to-pink-900/30',
    secondaryColor: 'text-fuchsia-400',
    accentHex: '#e879f9',
    iconName: 'Sparkles',
  },
];

const STORAGE_KEY = 'resona_mood_learning_records_v1';

/**
 * Load learned mood affinities from localStorage
 */
export function getMoodLearningRecords(): Record<string, MoodLearningRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

/**
 * Record a listening event to adapt and learn the user's emotional association
 */
export function recordMoodListenEvent(
  moodId: MoodId,
  trackId: string,
  event: 'listen' | 'complete' | 'like' | 'skip'
): void {
  if (typeof window === 'undefined') return;
  try {
    const records = getMoodLearningRecords();
    const key = `${moodId}_${trackId}`;
    const existing = records[key] || {
      moodId,
      trackId,
      listenCount: 0,
      completedCount: 0,
      liked: false,
      score: 50, // default midpoint
      lastUpdated: Date.now(),
    };

    if (event === 'listen') {
      existing.listenCount += 1;
      existing.score = Math.min(100, existing.score + 5);
    } else if (event === 'complete') {
      existing.completedCount += 1;
      existing.score = Math.min(100, existing.score + 15);
    } else if (event === 'like') {
      existing.liked = true;
      existing.score = Math.min(100, existing.score + 25);
    } else if (event === 'skip') {
      existing.score = Math.max(0, existing.score - 10);
    }

    existing.lastUpdated = Date.now();
    records[key] = existing;

    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // ignore localstorage error
  }
}

/**
 * Generate a smart recommended playlist based on user's selected feeling & learned preferences
 */
export function recommendTracksByMood(
  tracks: Track[],
  moodId: MoodId,
  energyPreference?: 'low' | 'mid' | 'high'
): { track: Track; score: number; isLearnedFavorite: boolean }[] {
  const records = getMoodLearningRecords();

  const scoredList = tracks.map((track) => {
    let baseScore = 40;

    // Mood tag match
    if (track.moodTags.includes(moodId)) {
      baseScore += 35;
    }

    // Energy level match
    if (energyPreference) {
      if (track.energy === energyPreference) baseScore += 15;
    } else {
      // Natural alignment
      if (moodId === 'sleep' && track.energy === 'low') baseScore += 20;
      if (moodId === 'focus' && track.energy !== 'high') baseScore += 15;
      if (moodId === 'motivate' && track.energy === 'high') baseScore += 20;
      if (moodId === 'party' && track.energy === 'high') baseScore += 20;
    }

    // Learned personal weight
    const key = `${moodId}_${track.id}`;
    const userRecord = records[key];
    let learnedBonus = 0;
    let isLearnedFavorite = false;

    if (userRecord) {
      // Calculate normalized bonus from past listening
      learnedBonus = (userRecord.score - 50) * 0.5; // up to +25 or -25
      if (userRecord.liked) learnedBonus += 15;
      if (userRecord.listenCount >= 2 && userRecord.score >= 70) {
        isLearnedFavorite = true;
      }
    }

    const finalScore = Math.max(10, Math.min(100, Math.round(baseScore + learnedBonus)));

    return {
      track,
      score: finalScore,
      isLearnedFavorite,
    };
  });

  // Sort by score descending with slight random jitter for variety
  return scoredList.sort((a, b) => {
    const jitter = (Math.random() - 0.5) * 8;
    return b.score + jitter - a.score;
  });
}
