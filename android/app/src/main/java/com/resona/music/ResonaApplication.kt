package com.resona.music

import android.app.Application
import androidx.room.Room
import com.resona.music.data.local.AppDatabase

class ResonaApplication : Application() {

    lateinit var database: AppDatabase
        private set

    override fun onCreate() {
        super.onCreate()
        instance = this

        database = Room.databaseBuilder(
            applicationContext,
            AppDatabase::class.java,
            "resona_music.db"
        ).fallbackToDestructiveMigration().build()
    }

    companion object {
        lateinit var instance: ResonaApplication
            private set
    }
}
