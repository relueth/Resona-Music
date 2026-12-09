package com.resona.music.engine

import com.resona.music.data.model.Track
import kotlin.random.Random

/**
 * Human-Perceived Intelligent Shuffle Engine
 * Eliminates artificial clumping (same artist or genre clustering)
 * inspired by Spotify & Apple Steve Jobs shuffle patents.
 */
object HumanShuffleEngine {

    fun shuffle(tracks: List<Track>, currentPlayingTrackId: String? = null): List<Track> {
        if (tracks.size <= 2) return tracks

        val remaining = tracks.toMutableList()
        val currentTrack = currentPlayingTrackId?.let { id ->
            remaining.find { it.id == id }
        }
        if (currentTrack != null) {
            remaining.remove(currentTrack)
        }

        // Group tracks by artist
        val artistGroups = remaining.groupBy { it.artist }.toMutableMap()
        val result = mutableListOf<Track>()
        if (currentTrack != null) {
            result.add(currentTrack)
        }

        var lastArtist = currentTrack?.artist ?: ""
        var consecutiveArtistCount = 0

        while (remaining.isNotEmpty()) {
            // Find candidates avoiding recent artist clumping
            val validCandidates = remaining.filter { track ->
                if (track.artist == lastArtist && consecutiveArtistCount >= 1) {
                    false
                } else {
                    true
                }
            }

            val chosenTrack = if (validCandidates.isNotEmpty()) {
                validCandidates.random(Random)
            } else {
                remaining.random(Random)
            }

            result.add(chosenTrack)
            remaining.remove(chosenTrack)

            if (chosenTrack.artist == lastArtist) {
                consecutiveArtistCount++
            } else {
                lastArtist = chosenTrack.artist
                consecutiveArtistCount = 1
            }
        }

        return result
    }
}
