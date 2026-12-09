package com.resona.music;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.os.Build;
import android.widget.RemoteViews;

public class ResonaMusicWidgetProvider extends AppWidgetProvider {
    public static final String ACTION_PLAY_PAUSE = "com.resona.music.ACTION_WIDGET_PLAY_PAUSE";
    public static final String ACTION_NEXT = "com.resona.music.ACTION_WIDGET_NEXT";
    public static final String ACTION_PREV = "com.resona.music.ACTION_WIDGET_PREV";
    private static final String PREFS_NAME = "resona_prefs";
    private static final String KEY_HIDE_THUMB = "hide_widget_thumb";

    private static String sCurrentTitle = "Resona Music";
    private static String sCurrentArtist = "タップして再生を開始";
    private static boolean sIsPlaying = false;
    private static Bitmap sCurrentArtwork = null;
    private static boolean sHideThumbnail = false;

    public static boolean isThumbnailHidden(Context context) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            sHideThumbnail = prefs.getBoolean(KEY_HIDE_THUMB, sHideThumbnail);
        } catch (Throwable t) {}
        return sHideThumbnail;
    }

    public static void setHideThumbnail(Context context, boolean hide) {
        sHideThumbnail = hide;
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().putBoolean(KEY_HIDE_THUMB, hide).apply();
        } catch (Throwable t) {}
        updateWidgetWithArt(context, sCurrentTitle, sCurrentArtist, sIsPlaying, sCurrentArtwork);
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        isThumbnailHidden(context);
        for (int id : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, id);
        }
    }

    public static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        try {
            boolean hideThumb = isThumbnailHidden(context);
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.resona_app_widget);
            views.setTextViewText(R.id.widget_title, sCurrentTitle);
            views.setTextViewText(R.id.widget_artist, sCurrentArtist);
            views.setTextViewText(R.id.widget_btn_play, sIsPlaying ? "⏸" : "▶");
            if (!hideThumb && sCurrentArtwork != null) {
                views.setImageViewBitmap(R.id.widget_icon, sCurrentArtwork);
            } else {
                views.setImageViewResource(R.id.widget_icon, R.mipmap.ic_launcher);
            }

            int flag = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ?
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE :
                PendingIntent.FLAG_UPDATE_CURRENT;

            // Open App on click
            Intent openIntent = new Intent(context, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent openPI = PendingIntent.getActivity(context, 0, openIntent, flag);
            views.setOnClickPendingIntent(R.id.widget_icon, openPI);
            views.setOnClickPendingIntent(R.id.widget_title, openPI);
            views.setOnClickPendingIntent(R.id.widget_artist, openPI);

            // Control Buttons
            Intent playIntent = new Intent(context, ResonaMusicWidgetProvider.class).setAction(ACTION_PLAY_PAUSE);
            views.setOnClickPendingIntent(R.id.widget_btn_play, PendingIntent.getBroadcast(context, 1, playIntent, flag));

            Intent nextIntent = new Intent(context, ResonaMusicWidgetProvider.class).setAction(ACTION_NEXT);
            views.setOnClickPendingIntent(R.id.widget_btn_next, PendingIntent.getBroadcast(context, 2, nextIntent, flag));

            Intent prevIntent = new Intent(context, ResonaMusicWidgetProvider.class).setAction(ACTION_PREV);
            views.setOnClickPendingIntent(R.id.widget_btn_prev, PendingIntent.getBroadcast(context, 3, prevIntent, flag));

            appWidgetManager.updateAppWidget(appWidgetId, views);
        } catch (Throwable t) {}
    }

    public static void updateWidget(Context context, String title, String artist, boolean isPlaying) {
        updateWidgetWithArt(context, title, artist, isPlaying, sCurrentArtwork);
    }

    public static void updateWidgetWithArt(Context context, String title, String artist, boolean isPlaying, Bitmap artwork) {
        if (title != null && !title.isEmpty()) sCurrentTitle = title;
        if (artist != null && !artist.isEmpty()) sCurrentArtist = artist;
        sIsPlaying = isPlaying;
        if (artwork != null) sCurrentArtwork = artwork;

        try {
            AppWidgetManager manager = AppWidgetManager.getInstance(context);
            ComponentName cn = new ComponentName(context, ResonaMusicWidgetProvider.class);
            int[] ids = manager.getAppWidgetIds(cn);
            if (ids != null && ids.length > 0) {
                for (int id : ids) {
                    updateAppWidget(context, manager, id);
                }
            }
        } catch (Exception e) {}
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        String action = intent != null ? intent.getAction() : null;
        if (action == null) return;

        Intent broadcastToMain = new Intent("com.resona.music.INTERNAL_CONTROL");
        broadcastToMain.setPackage(context.getPackageName());

        if (ACTION_PLAY_PAUSE.equals(action)) {
            sIsPlaying = !sIsPlaying;
            updateWidgetWithArt(context, sCurrentTitle, sCurrentArtist, sIsPlaying, sCurrentArtwork);
            broadcastToMain.putExtra("command", "play_pause");
            context.sendBroadcast(broadcastToMain);
        } else if (ACTION_NEXT.equals(action)) {
            broadcastToMain.putExtra("command", "next");
            context.sendBroadcast(broadcastToMain);
        } else if (ACTION_PREV.equals(action)) {
            broadcastToMain.putExtra("command", "prev");
            context.sendBroadcast(broadcastToMain);
        }
    }
}
