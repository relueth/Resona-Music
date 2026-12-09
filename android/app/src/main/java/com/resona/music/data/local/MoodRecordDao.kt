package com.resona.music.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import kotlinx.coroutines.flow.Flow

@Dao
interface MoodRecordDao {

    @Query("SELECT * FROM mood_learning_records WHERE moodId = :moodId ORDER BY affinityScore DESC")
    fun getRecordsForMood(moodId: String): Flow<List<MoodRecordEntity>>

    @Query("SELECT * FROM mood_learning_records WHERE moodId = :moodId AND trackId = :trackId LIMIT 1")
    suspend fun findRecord(moodId: String, trackId: String): MoodRecordEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertRecord(record: MoodRecordEntity): Long

    @Update
    suspend fun updateRecord(record: MoodRecordEntity)

    @Query("DELETE FROM mood_learning_records")
    suspend fun clearAll()
}
