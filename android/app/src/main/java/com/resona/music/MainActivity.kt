package com.resona.music

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.LibraryMusic
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Repeat
import androidx.compose.material.icons.filled.RepeatOne
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Shuffle
import androidx.compose.material.icons.filled.SkipNext
import androidx.compose.material.icons.filled.Sparkles
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.resona.music.data.model.Track
import com.resona.music.engine.HumanShuffleEngine

class MainActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        setContent {
            val darkColors = darkColorScheme(
                primary = Color(0xFFF43F5E),
                secondary = Color(0xFF8B5CF6),
                background = Color(0xFF090A0F),
                surface = Color(0xFF13141F)
            )

            MaterialTheme(colorScheme = darkColors) {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    ResonaAppRoot()
                }
            }
        }
    }
}

enum class NavigationTab {
    HOME,
    SEARCH,
    FEELING,
    LIBRARY
}

@Composable
fun ResonaAppRoot() {
    var selectedTab by remember { mutableStateOf(NavigationTab.HOME) }
    var currentTrack by remember {
        mutableStateOf<Track?>(
            Track(
                id = "t1",
                youtubeId = "mAKsZ26SabQ",
                title = "アイドル (Idol)",
                artist = "YOASOBI",
                album = "THE BOOK 3",
                duration = 213,
                thumbnail = ""
            )
        )
    }
    var isPlaying by remember { mutableStateOf(false) }
    var repeatMode by remember { mutableStateOf("all") } // "off", "all", "one"
    var isHumanShuffle by remember { mutableStateOf(true) }

    Scaffold(
        bottomBar = {
            Column {
                // Persistent Mini Player Pill
                currentTrack?.let { track ->
                    Card(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 12.dp, vertical = 6.dp),
                        shape = RoundedCornerShape(20.dp),
                        colors = CardDefaults.cardColors(
                            containerColor = Color(0xFF1A1B28)
                        )
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 14.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.weight(1f)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(42.dp)
                                        .clip(RoundedCornerShape(12.dp))
                                        .background(Color(0xFFF43F5E)),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(
                                        imageVector = Icons.Default.PlayArrow,
                                        contentDescription = null,
                                        tint = Color.White
                                    )
                                }
                                Spacer(modifier = Modifier.width(12.dp))
                                Column {
                                    Text(
                                        text = track.title,
                                        color = Color.White,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 14.sp,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = track.artist,
                                        color = Color(0xFF94A3B8),
                                        fontSize = 12.sp,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }

                            Row(verticalAlignment = Alignment.CenterVertically) {
                                IconButton(onClick = {
                                    repeatMode = when (repeatMode) {
                                        "off" -> "all"
                                        "all" -> "one"
                                        else -> "off"
                                    }
                                }) {
                                    Icon(
                                        imageVector = if (repeatMode == "one") Icons.Default.RepeatOne else Icons.Default.Repeat,
                                        contentDescription = "Repeat",
                                        tint = if (repeatMode != "off") Color(0xFFF43F5E) else Color(0xFF64748B)
                                    )
                                }

                                IconButton(
                                    onClick = { isPlaying = !isPlaying },
                                    modifier = Modifier
                                        .size(40.dp)
                                        .clip(CircleShape)
                                        .background(Color(0xFFF43F5E))
                                ) {
                                    Icon(
                                        imageVector = if (isPlaying) Icons.Default.Pause else Icons.Default.PlayArrow,
                                        contentDescription = "Play/Pause",
                                        tint = Color.White
                                    )
                                }
                            }
                        }
                    }
                }

                // Bottom Navigation Bar with Icons ONLY (No text, per user specification)
                NavigationBar(
                    containerColor = Color(0xFF0F1017),
                    tonalElevation = 0.dp
                ) {
                    val colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = Color(0xFFF43F5E),
                        unselectedIconColor = Color(0xFF64748B),
                        indicatorColor = Color(0x22F43F5E)
                    )

                    NavigationBarItem(
                        selected = selectedTab == NavigationTab.HOME,
                        onClick = { selectedTab = NavigationTab.HOME },
                        icon = { Icon(Icons.Default.Home, contentDescription = "Home") },
                        colors = colors
                    )
                    NavigationBarItem(
                        selected = selectedTab == NavigationTab.SEARCH,
                        onClick = { selectedTab = NavigationTab.SEARCH },
                        icon = { Icon(Icons.Default.Search, contentDescription = "Search") },
                        colors = colors
                    )
                    NavigationBarItem(
                        selected = selectedTab == NavigationTab.FEELING,
                        onClick = { selectedTab = NavigationTab.FEELING },
                        icon = { Icon(Icons.Default.Sparkles, contentDescription = "Feeling") },
                        colors = colors
                    )
                    NavigationBarItem(
                        selected = selectedTab == NavigationTab.LIBRARY,
                        onClick = { selectedTab = NavigationTab.LIBRARY },
                        icon = { Icon(Icons.Default.LibraryMusic, contentDescription = "Library") },
                        colors = colors
                    )
                }
            }
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .background(Color(0xFF090A0F))
        ) {
            when (selectedTab) {
                NavigationTab.HOME -> HomeContent(onTrackSelect = { currentTrack = it; isPlaying = true })
                NavigationTab.SEARCH -> SearchContent(onTrackSelect = { currentTrack = it; isPlaying = true })
                NavigationTab.FEELING -> FeelingContent(onTrackSelect = { currentTrack = it; isPlaying = true })
                NavigationTab.LIBRARY -> LibraryContent()
            }
        }
    }
}

@Composable
fun HomeContent(onTrackSelect: (Track) -> Unit) {
    val sampleTracks = remember {
        listOf(
            Track("1", "mAKsZ26SabQ", "アイドル", "YOASOBI", "THE BOOK 3", 213, ""),
            Track("2", "7zCe4_977FU", "怪獣の花唄", "Vaundy", "strobo", 225, ""),
            Track("3", "X2_s40k1rQI", "ライラック", "Mrs. GREEN APPLE", "Lilac", 204, "")
        )
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
    ) {
        item {
            Text(
                text = "Resona Music",
                fontSize = 24.sp,
                fontWeight = FontWeight.Bold,
                color = Color.White
            )
            Spacer(modifier = Modifier.height(16.dp))
        }

        items(sampleTracks) { track ->
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 8.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(Color(0xFF13141F))
                    .clickable { onTrackSelect(track) }
                    .padding(12.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(
                    modifier = Modifier
                        .size(48.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(Color(0xFF2A2B3D)),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(Icons.Default.PlayArrow, contentDescription = null, tint = Color.White)
                }
                Spacer(modifier = Modifier.width(12.dp))
                Column {
                    Text(text = track.title, color = Color.White, fontWeight = FontWeight.SemiBold)
                    Text(text = track.artist, color = Color(0xFF94A3B8), fontSize = 12.sp)
                }
            }
        }
    }
}

@Composable
fun SearchContent(onTrackSelect: (Track) -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
    ) {
        Text(
            text = "YouTube 検索",
            fontSize = 22.sp,
            fontWeight = FontWeight.Bold,
            color = Color.White
        )
        Spacer(modifier = Modifier.height(12.dp))
        Text(
            text = "YouTubeの数億曲から検索して即座に広告なし再生",
            color = Color(0xFF94A3B8),
            fontSize = 14.sp
        )
    }
}

@Composable
fun FeelingContent(onTrackSelect: (Track) -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
    ) {
        Text(
            text = "フィーリング・レコメンド",
            fontSize = 22.sp,
            fontWeight = FontWeight.Bold,
            color = Color.White
        )
        Spacer(modifier = Modifier.height(12.dp))
        Text(
            text = "気分に応じたAIレコメンド＆再生履歴学習エンジン",
            color = Color(0xFF94A3B8),
            fontSize = 14.sp
        )
    }
}

@Composable
fun LibraryContent() {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
    ) {
        Text(
            text = "ライブラリ",
            fontSize = 22.sp,
            fontWeight = FontWeight.Bold,
            color = Color.White
        )
        Spacer(modifier = Modifier.height(12.dp))
        Text(
            text = "お気に入りの曲とプレイリスト",
            color = Color(0xFF94A3B8),
            fontSize = 14.sp
        )
    }
}
