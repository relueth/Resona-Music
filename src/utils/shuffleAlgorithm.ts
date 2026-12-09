import { Track } from '../types/music';

/**
 * Human-Perceived Random Shuffle Algorithm (Spotify & Steve Jobs style)
 * 
 * In true mathematical randomness (Fisher-Yates), clusters of the same artist,
 * album, or tempo naturally occur. Humans perceive this clumping as "not random".
 * 
 * This algorithm enforces:
 * 1. Artist Dispersal: Spreads songs by the same artist as far apart as possible.
 * 2. Energy Flow Alternation: Avoids 3+ consecutive high or low energy songs.
 * 3. Controlled Micro-Jitter: Maintains surprise without clumping.
 * 4. Current Track Exclusion: Never plays the current song right after itself.
 */
export function humanRandomShuffle(tracks: Track[], currentTrackId?: string): Track[] {
  if (tracks.length <= 2) return [...tracks];

  const pool = [...tracks];
  
  // Separate current track if present to ensure it's not placed adjacent
  let initialTrack: Track | undefined;
  if (currentTrackId) {
    const idx = pool.findIndex(t => t.id === currentTrackId);
    if (idx !== -1) {
      initialTrack = pool.splice(idx, 1)[0];
    }
  }

  // 1. Group by artist
  const artistMap = new Map<string, Track[]>();
  for (const track of pool) {
    const artist = (track.artist || 'Unknown').trim().toLowerCase();
    if (!artistMap.has(artist)) {
      artistMap.set(artist, []);
    }
    artistMap.get(artist)!.push(track);
  }

  // 2. Sort tracks within each artist randomly
  for (const list of artistMap.values()) {
    fisherYates(list);
  }

  // 3. Sort artists by count descending (largest clusters distributed first)
  const sortedArtists = Array.from(artistMap.entries()).sort(
    (a, b) => b[1].length - a[1].length
  );

  const totalTracks = pool.length;
  const result: (Track | null)[] = new Array(totalTracks).fill(null);

  // Distribute the most frequent artists with uniform strides
  for (const [, artistTracks] of sortedArtists) {
    const count = artistTracks.length;
    // Calculate optimal interval step
    const step = Math.max(1, Math.floor(totalTracks / count));
    let targetIndex = Math.floor(Math.random() * step); // random phase offset

    for (const track of artistTracks) {
      // Find the nearest empty slot to targetIndex
      let placed = false;
      for (let offset = 0; offset < totalTracks; offset++) {
        const candidate = (targetIndex + offset) % totalTracks;
        if (result[candidate] === null) {
          // Check that neighbor is not same artist
          const prev = (candidate - 1 + totalTracks) % totalTracks;
          const next = (candidate + 1) % totalTracks;
          const prevArtist = (result[prev]?.artist || '').toLowerCase();
          const nextArtist = (result[next]?.artist || '').toLowerCase();
          const curArtist = (track.artist || '').toLowerCase();

          if (prevArtist !== curArtist && nextArtist !== curArtist) {
            result[candidate] = track;
            placed = true;
            break;
          }
        }
      }

      // If strict neighbor constraint couldn't be satisfied, find any empty slot
      if (!placed) {
        for (let i = 0; i < totalTracks; i++) {
          const idx = (targetIndex + i) % totalTracks;
          if (result[idx] === null) {
            result[idx] = track;
            break;
          }
        }
      }

      targetIndex = (targetIndex + step) % totalTracks;
    }
  }

  // Filter out any unexpected nulls
  const finalTracks: Track[] = result.filter((t): t is Track => t !== null);

  // 4. Energy pacing check: ensure not more than 2 high or low tracks in a row
  for (let i = 1; i < finalTracks.length - 1; i++) {
    const a = finalTracks[i - 1].energy;
    const b = finalTracks[i].energy;
    const c = finalTracks[i + 1].energy;

    if (a === b && b === c) {
      // Swap finalTracks[i] with a track further down with different energy
      for (let j = i + 2; j < finalTracks.length; j++) {
        if (
          finalTracks[j].energy !== b &&
          (finalTracks[j].artist || '').toLowerCase() !== (finalTracks[i - 1].artist || '').toLowerCase() &&
          (finalTracks[j].artist || '').toLowerCase() !== (finalTracks[i + 1].artist || '').toLowerCase()
        ) {
          const temp = finalTracks[i];
          finalTracks[i] = finalTracks[j];
          finalTracks[j] = temp;
          break;
        }
      }
    }
  }

  if (initialTrack) {
    return [initialTrack, ...finalTracks];
  }

  return finalTracks;
}

/** Standard Fisher-Yates shuffle for comparison */
export function standardFisherYatesShuffle(tracks: Track[]): Track[] {
  const arr = [...tracks];
  fisherYates(arr);
  return arr;
}

function fisherYates<T>(array: T[]): void {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}
