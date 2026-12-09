package com.resona.music.data.model

data class MoodOption(
    val id: String,
    val label: String,
    val tagline: String,
    val primaryColorHex: String,
    val secondaryColorHex: String,
    val targetBpmRange: Pair<Int, Int>,
    val targetEnergy: Double
)
