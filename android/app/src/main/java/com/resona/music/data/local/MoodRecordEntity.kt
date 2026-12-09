package com.resona.music.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "mood_learning_records")
data class MoodRecordEntity(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0,
    val moodId: String,
    val trackId: String,
    val listenCount: Int = 1,
    val completedCount: Int = 0,
    val skipCount: Int = 0,
    val liked: Boolean = false,
    val affinityScore: Double = 0.5,
    val lastListenedAt: Long = System.currentTimeMillis()
)
