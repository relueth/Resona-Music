package com.resona.music.data.model

data class SyncedLyricLine(
    val time: Double, // in seconds
    val text: String
)

data class Track(
    val id: String,
    val youtubeId: String,
    val title: String,
    val artist: String,
    val album: String,
    val duration: Int, // in seconds
    val thumbnail: String,
    val moodTags: List<String> = emptyList(),
    val bpm: Int = 120,
    val energy: Double = 0.7,
    val syncedLyrics: List<SyncedLyricLine> = emptyList()
)

data class Playlist(
    val id: String,
    val title: String,
    val description: String,
    val coverUrl: String,
    val tracks: List<Track>
)
