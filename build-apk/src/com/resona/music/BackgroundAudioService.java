package com.resona.music;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

public class BackgroundAudioService extends Service {
    public static final String ACTION_UPDATE = "com.resona.music.ACTION_SERVICE_UPDATE";
    public static final String ACTION_PLAY_PAUSE = "com.resona.music.ACTION_NOTIF_PLAY_PAUSE";
    public static final String ACTION_NEXT = "com.resona.music.ACTION_NOTIF_NEXT";
    public static final String ACTION_PREV = "com.resona.music.ACTION_NOTIF_PREV";

    private PowerManager.WakeLock wakeLock;
    private MediaSession mediaSession;
    private static final int NOTIF_ID = 1001;
    private static final String CHANNEL_ID = "resona_audio_playback";

    private String currentTitle = "Resona Music";
    private String currentArtist = "高音質バックグラウンド再生";
    private boolean currentIsPlaying = false;
    private long currentDurationMs = 210000L;
    private long currentPositionMs = 0L;
    private String currentThumbUrl = "";
    private Bitmap currentArtwork = null;
    private boolean hideThumbnail = false;

    @Override
    public void onCreate() {
        super.onCreate();
        hideThumbnail = ResonaMusicWidgetProvider.isThumbnailHidden(this);
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "Resona:BackgroundAudioLock");
            wakeLock.setReferenceCounted(false);
            try {
                wakeLock.acquire();
            } catch (Exception e) {}
        }
        createNotificationChannel();
        initMediaSession();
    }

    private void initMediaSession() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) return;
        try {
            mediaSession = new MediaSession(this, "ResonaMusicSession");
            mediaSession.setFlags(
                MediaSession.FLAG_HANDLES_MEDIA_BUTTONS |
                MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS
            );
            mediaSession.setCallback(new MediaSession.Callback() {
                @Override
                public void onPlay() {
                    sendControlToActivity("play", -1L);
                }

                @Override
                public void onPause() {
                    sendControlToActivity("pause", -1L);
                }

                @Override
                public void onSkipToNext() {
                    sendControlToActivity("next", -1L);
                }

                @Override
                public void onSkipToPrevious() {
                    sendControlToActivity("prev", -1L);
                }

                @Override
                public void onSeekTo(long pos) {
                    currentPositionMs = pos;
                    updateMediaSessionState();
                    sendControlToActivity("seek", pos);
                }
            });
            mediaSession.setActive(true);
        } catch (Exception e) {}
    }

    private void sendControlToActivity(String command, long seekPosMs) {
        Intent broadcast = new Intent("com.resona.music.INTERNAL_CONTROL");
        broadcast.setPackage(getPackageName());
        broadcast.putExtra("command", command);
        if (seekPosMs >= 0L) {
            broadcast.putExtra("seek_ms", seekPosMs);
        }
        try {
            sendBroadcast(broadcast);
        } catch (Exception e) {}
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Resona Music 再生コントロール",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("通知領域およびロック画面のメディアコントロールウィジェット");
            channel.setShowBadge(false);
            channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) {
                nm.createNotificationChannel(channel);
            }
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        try {
            String action = intent != null ? intent.getAction() : null;

            if (ACTION_PLAY_PAUSE.equals(action)) {
                currentIsPlaying = !currentIsPlaying;
                sendControlToActivity("play_pause", -1L);
                updateMediaSessionState();
                postMediaNotification();
                ResonaMusicWidgetProvider.updateWidgetWithArt(this, currentTitle, currentArtist, currentIsPlaying, currentArtwork);
                return START_STICKY;
            } else if (ACTION_NEXT.equals(action)) {
                sendControlToActivity("next", -1L);
                return START_STICKY;
            } else if (ACTION_PREV.equals(action)) {
                sendControlToActivity("prev", -1L);
                return START_STICKY;
            }

            if (intent != null) {
                if (intent.hasExtra("title")) {
                    String t = intent.getStringExtra("title");
                    if (t != null && !t.isEmpty()) currentTitle = t;
                }
                if (intent.hasExtra("artist")) {
                    String a = intent.getStringExtra("artist");
                    if (a != null && !a.isEmpty()) currentArtist = a;
                }
                if (intent.hasExtra("isPlaying")) {
                    currentIsPlaying = intent.getBooleanExtra("isPlaying", currentIsPlaying);
                }
                if (intent.hasExtra("durationMs")) {
                    long dur = intent.getLongExtra("durationMs", currentDurationMs);
                    if (dur > 0) currentDurationMs = dur;
                }
                if (intent.hasExtra("positionMs")) {
                    currentPositionMs = intent.getLongExtra("positionMs", currentPositionMs);
                }
                if (intent.hasExtra("hideThumbnail")) {
                    hideThumbnail = intent.getBooleanExtra("hideThumbnail", hideThumbnail);
                } else {
                    hideThumbnail = ResonaMusicWidgetProvider.isThumbnailHidden(this);
                }
                if (intent.hasExtra("thumbnail")) {
                    final String thumb = intent.getStringExtra("thumbnail");
                    if (thumb != null && !thumb.isEmpty() && !thumb.equals(currentThumbUrl)) {
                        currentThumbUrl = thumb;
                        fetchArtworkAsync(thumb);
                    }
                }
            }

            updateMediaSessionMetadata();
            updateMediaSessionState();
            postMediaNotification();
            ResonaMusicWidgetProvider.updateWidgetWithArt(this, currentTitle, currentArtist, currentIsPlaying, currentArtwork);
        } catch (Throwable t) {}
        return START_STICKY;
    }

    private void fetchArtworkAsync(final String urlStr) {
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    URL url = new URL(urlStr);
                    HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                    conn.setConnectTimeout(5000);
                    conn.setReadTimeout(5000);
                    conn.setDoInput(true);
                    conn.connect();
                    InputStream is = conn.getInputStream();
                    Bitmap bmp = BitmapFactory.decodeStream(is);
                    is.close();
                    conn.disconnect();
                    if (bmp != null && urlStr.equals(currentThumbUrl)) {
                        // Downscale bitmap to <= 256px to prevent Binder memory bloat on RemoteViews / MediaSession
                        int maxDim = Math.max(bmp.getWidth(), bmp.getHeight());
                        if (maxDim > 256) {
                            float scale = 256f / maxDim;
                            int w = Math.max(1, Math.round(bmp.getWidth() * scale));
                            int h = Math.max(1, Math.round(bmp.getHeight() * scale));
                            Bitmap scaled = Bitmap.createScaledBitmap(bmp, w, h, true);
                            if (scaled != bmp) {
                                bmp.recycle();
                                bmp = scaled;
                            }
                        }
                        currentArtwork = bmp;
                        updateMediaSessionMetadata();
                        postMediaNotification();
                        ResonaMusicWidgetProvider.updateWidgetWithArt(
                            BackgroundAudioService.this,
                            currentTitle,
                            currentArtist,
                            currentIsPlaying,
                            currentArtwork
                        );
                    }
                } catch (Exception e) {}
            }
        }).start();
    }

    private void updateMediaSessionMetadata() {
        if (mediaSession == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) return;
        try {
            MediaMetadata.Builder meta = new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, currentTitle)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, currentArtist)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, "Resona Music")
                .putLong(MediaMetadata.METADATA_KEY_DURATION, currentDurationMs);
            if (!hideThumbnail && currentArtwork != null) {
                meta.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, currentArtwork);
                meta.putBitmap(MediaMetadata.METADATA_KEY_ART, currentArtwork);
            }
            mediaSession.setMetadata(meta.build());
        } catch (Exception e) {}
    }

    private void updateMediaSessionState() {
        if (mediaSession == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) return;
        try {
            long actions = PlaybackState.ACTION_PLAY
                | PlaybackState.ACTION_PAUSE
                | PlaybackState.ACTION_PLAY_PAUSE
                | PlaybackState.ACTION_SKIP_TO_NEXT
                | PlaybackState.ACTION_SKIP_TO_PREVIOUS
                | PlaybackState.ACTION_SEEK_TO;
            int state = currentIsPlaying ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED;
            float speed = currentIsPlaying ? 1.0f : 0.0f;

            PlaybackState playbackState = new PlaybackState.Builder()
                .setActions(actions)
                .setState(state, currentPositionMs, speed)
                .build();
            mediaSession.setPlaybackState(playbackState);
            mediaSession.setActive(true);
        } catch (Exception e) {}
    }

    private void postMediaNotification() {
        try {
            int pendingFlags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
                ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                : PendingIntent.FLAG_UPDATE_CURRENT;

            Intent openIntent = new Intent(this, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent contentPI = PendingIntent.getActivity(this, 0, openIntent, pendingFlags);

            Intent prevIntent = new Intent(this, BackgroundAudioService.class).setAction(ACTION_PREV);
            PendingIntent prevPI = PendingIntent.getService(this, 10, prevIntent, pendingFlags);

            Intent playPauseIntent = new Intent(this, BackgroundAudioService.class).setAction(ACTION_PLAY_PAUSE);
            PendingIntent playPausePI = PendingIntent.getService(this, 11, playPauseIntent, pendingFlags);

            Intent nextIntent = new Intent(this, BackgroundAudioService.class).setAction(ACTION_NEXT);
            PendingIntent nextPI = PendingIntent.getService(this, 12, nextIntent, pendingFlags);

            Notification.Builder builder;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                builder = new Notification.Builder(this, CHANNEL_ID);
            } else {
                builder = new Notification.Builder(this);
            }

            int playPauseIcon = currentIsPlaying
                ? android.R.drawable.ic_media_pause
                : android.R.drawable.ic_media_play;
            String playPauseLabel = currentIsPlaying ? "一時停止" : "再生";

            builder.setContentTitle(currentTitle)
                .setContentText(currentArtist)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentIntent(contentPI)
                .setOngoing(currentIsPlaying)
                .setOnlyAlertOnce(true)
                .addAction(android.R.drawable.ic_media_previous, "前の曲", prevPI)
                .addAction(playPauseIcon, playPauseLabel, playPausePI)
                .addAction(android.R.drawable.ic_media_next, "次の曲", nextPI);

            if (!hideThumbnail && currentArtwork != null) {
                builder.setLargeIcon(currentArtwork);
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                builder.setVisibility(Notification.VISIBILITY_PUBLIC);
                Notification.MediaStyle style = new Notification.MediaStyle()
                    .setShowActionsInCompactView(0, 1, 2);
                if (mediaSession != null) {
                    style.setMediaSession(mediaSession.getSessionToken());
                }
                builder.setStyle(style);
            }

            Notification notif = builder.build();
            try {
                startForeground(NOTIF_ID, notif);
            } catch (Throwable e) {
                try {
                    NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                    if (nm != null) nm.notify(NOTIF_ID, notif);
                } catch (Throwable ex) {}
            }
        } catch (Throwable t) {}
    }

    @Override
    public void onDestroy() {
        if (mediaSession != null) {
            try {
                mediaSession.setActive(false);
                mediaSession.release();
            } catch (Exception e) {}
        }
        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
            } catch (Exception e) {}
        }
        stopForeground(true);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
