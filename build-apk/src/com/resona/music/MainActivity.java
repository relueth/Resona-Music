package com.resona.music;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.KeyEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import android.widget.Toast;

import java.io.InputStream;
import java.io.ByteArrayInputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import android.view.ViewGroup;
import android.webkit.RenderProcessGoneDetail;

public class MainActivity extends Activity {
    private WebView webView;
    private ProgressBar progressBar;
    private PowerManager.WakeLock wakeLock;
    private TextToSpeech novelTts;
    private volatile boolean isNovelTtsReady = false;

    private BroadcastReceiver widgetCommandReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (webView == null || intent == null) return;
            String command = intent.getStringExtra("command");
            if ("play_pause".equals(command)) {
                webView.evaluateJavascript("window.onResonaPlayPause && window.onResonaPlayPause();", null);
            } else if ("play".equals(command)) {
                webView.evaluateJavascript("window.onResonaPlay && window.onResonaPlay();", null);
            } else if ("pause".equals(command)) {
                webView.evaluateJavascript("window.onResonaPause && window.onResonaPause();", null);
            } else if ("next".equals(command)) {
                webView.evaluateJavascript("window.onResonaNext && window.onResonaNext();", null);
            } else if ("prev".equals(command)) {
                webView.evaluateJavascript("window.onResonaPrev && window.onResonaPrev();", null);
            } else if ("seek".equals(command)) {
                long seekMs = intent.getLongExtra("seek_ms", -1L);
                if (seekMs >= 0L) {
                    double secs = seekMs / 1000.0;
                    webView.evaluateJavascript("window.onResonaSeekTo && window.onResonaSeekTo(" + secs + ");", null);
                }
            }
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        requestWindowFeature(Window.FEATURE_NO_TITLE);

        // Native Android Navigation & Status Bar Styling
        Window window = getWindow();
        window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS);
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            window.setStatusBarColor(Color.parseColor("#090A0F"));
            window.setNavigationBarColor(Color.parseColor("#090A0F"));
        }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#090A0F"));

        webView = new BackgroundAudioWebView(this);
        webView.setBackgroundColor(Color.parseColor("#090A0F"));
        setupWebView(webView);

        progressBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progressBar.setMax(100);
        progressBar.setVisibility(View.GONE);

        FrameLayout.LayoutParams pbParams = new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, 8
        );
        root.addView(webView, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT
        ));
        root.addView(progressBar, pbParams);

        setContentView(root);

        // CPU WakeLock for unbroken continuous background audio
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "Resona:MainAudioLock");
            wakeLock.setReferenceCounted(false);
            try {
                wakeLock.acquire();
            } catch (Exception e) {}
        }

        // Request Audio Focus
        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (am != null) {
            am.requestAudioFocus(null, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN);
        }

        // Request POST_NOTIFICATIONS on Android 13+ so Lock Screen / Notification Media Widget displays
        if (Build.VERSION.SDK_INT >= 33) {
            try {
                if (checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[] { "android.permission.POST_NOTIFICATIONS" }, 1001);
                }
            } catch (Throwable t) {}
        }

        // Start Background Service safely while Activity is in foreground
        try {
            Intent serviceIntent = new Intent(this, BackgroundAudioService.class);
            serviceIntent.putExtra("title", "Super Music");
            serviceIntent.putExtra("artist", "バックグラウンド高音質再生 Ready");
            serviceIntent.putExtra("isPlaying", false);
            startService(serviceIntent);
        } catch (Throwable t) {}

        // Register Widget & Media Control Receiver safely for Android 13/14+
        try {
            IntentFilter filter = new IntentFilter("com.resona.music.INTERNAL_CONTROL");
            if (Build.VERSION.SDK_INT >= 33) {
                registerReceiver(widgetCommandReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
            } else {
                registerReceiver(widgetCommandReceiver, filter);
            }
        } catch (Throwable t) {}

        // Initialize Android Native Text-To-Speech for Narou/Kakuyomu Audiobook Narration
        try {
            novelTts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
                @Override
                public void onInit(int status) {
                    if (status == TextToSpeech.SUCCESS && novelTts != null) {
                        try {
                            int res = novelTts.setLanguage(Locale.JAPANESE);
                            isNovelTtsReady = (res != TextToSpeech.LANG_MISSING_DATA && res != TextToSpeech.LANG_NOT_SUPPORTED);
                            if (!isNovelTtsReady) {
                                novelTts.setLanguage(Locale.getDefault());
                                isNovelTtsReady = true;
                            }
                            if (Build.VERSION.SDK_INT >= 15) {
                                novelTts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                                    @Override
                                    public void onStart(String utteranceId) {}

                                    @Override
                                    public void onDone(final String utteranceId) {
                                        if (webView != null && utteranceId != null) {
                                            webView.post(new Runnable() {
                                                @Override
                                                public void run() {
                                                    String safeId = utteranceId.replace("'", "");
                                                    webView.evaluateJavascript(
                                                        "window.onResonaTtsDone && window.onResonaTtsDone('" + safeId + "');",
                                                        null
                                                    );
                                                }
                                            });
                                        }
                                    }

                                    @Override
                                    public void onError(String utteranceId) {
                                        onDone(utteranceId);
                                    }
                                });
                            }
                        } catch (Throwable t) {}
                    }
                }
            });
        } catch (Throwable t) {}

        // Load application under secure local HTTPS virtual domain
        // This grants full YouTube IFrame playback permissions without file:// restrictions!
        webView.loadUrl("https://resona.app/index.html");
    }

    private void setupWebView(WebView wv) {
        WebSettings ws = wv.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setAllowFileAccess(true);
        ws.setAllowContentAccess(true);
        ws.setAllowFileAccessFromFileURLs(true);
        ws.setAllowUniversalAccessFromFileURLs(true);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        ws.setUseWideViewPort(true);
        ws.setLoadWithOverviewMode(true);
        ws.setSupportZoom(false);
        ws.setCacheMode(WebSettings.LOAD_DEFAULT);
        ws.setUserAgentString(ws.getUserAgentString() + " ResonaAndroidApp/1.0.0");

        // Native feel configurations
        wv.setVerticalScrollBarEnabled(false);
        wv.setHorizontalScrollBarEnabled(false);
        wv.setOverScrollMode(View.OVER_SCROLL_NEVER);

        wv.addJavascriptInterface(new ResonaNativeBridge(this), "ResonaNative");

        wv.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                if (newProgress < 100) {
                    progressBar.setVisibility(View.VISIBLE);
                    progressBar.setProgress(newProgress);
                } else {
                    progressBar.setVisibility(View.GONE);
                }
            }
        });

        wv.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("resona.app".equals(uri.getHost())) {
                    String path = uri.getPath();

                    // Background non-blocking execution of YouTube Search
                    if (path != null && path.startsWith("/api/youtube/search")) {
                        try {
                            String q = uri.getQueryParameter("q");
                            String liveParam = uri.getQueryParameter("live");
                            String sortParam = uri.getQueryParameter("sort");
                            boolean liveOnly = "1".equals(liveParam) || "true".equalsIgnoreCase(liveParam);
                            boolean sortByDate = "date".equalsIgnoreCase(sortParam);
                            String jsonArray = YouTubeNativeSearcher.search(q != null ? q : "", liveOnly, sortByDate);
                            String resp = "{\"results\":" + jsonArray + "}";
                            Map<String, String> headers = new HashMap<String, String>();
                            headers.put("Access-Control-Allow-Origin", "*");
                            headers.put("Content-Type", "application/json; charset=UTF-8");
                            InputStream is = new ByteArrayInputStream(resp.getBytes("UTF-8"));
                            return new WebResourceResponse("application/json", "UTF-8", 200, "OK", headers, is);
                        } catch (Exception e) {}
                    }

                    // Background non-blocking execution of YouTube Suggestions
                    if (path != null && path.startsWith("/api/youtube/suggest")) {
                        try {
                            String q = uri.getQueryParameter("q");
                            String jsonArray = YouTubeNativeSearcher.getSuggestions(q != null ? q : "");
                            String resp = "{\"suggestions\":" + jsonArray + "}";
                            Map<String, String> headers = new HashMap<String, String>();
                            headers.put("Access-Control-Allow-Origin", "*");
                            headers.put("Content-Type", "application/json; charset=UTF-8");
                            InputStream is = new ByteArrayInputStream(resp.getBytes("UTF-8"));
                            return new WebResourceResponse("application/json", "UTF-8", 200, "OK", headers, is);
                        } catch (Exception e) {}
                    }

                    // Background non-blocking execution of Web Novel Search / Work / Chapter APIs
                    if (path != null && path.startsWith("/api/novel/search")) {
                        try {
                            String q = uri.getQueryParameter("q");
                            String src = uri.getQueryParameter("source");
                            String resp = NovelNativeFetcher.search(q != null ? q : "", src != null ? src : "all");
                            Map<String, String> headers = new HashMap<String, String>();
                            headers.put("Access-Control-Allow-Origin", "*");
                            headers.put("Content-Type", "application/json; charset=UTF-8");
                            InputStream is = new ByteArrayInputStream(resp.getBytes("UTF-8"));
                            return new WebResourceResponse("application/json", "UTF-8", 200, "OK", headers, is);
                        } catch (Exception e) {}
                    }

                    if (path != null && path.startsWith("/api/novel/work")) {
                        try {
                            String urlParam = uri.getQueryParameter("url");
                            String pageStr = uri.getQueryParameter("page");
                            int page = pageStr != null ? Integer.parseInt(pageStr) : 1;
                            String resp = NovelNativeFetcher.fetchWork(urlParam != null ? urlParam : "", page);
                            Map<String, String> headers = new HashMap<String, String>();
                            headers.put("Access-Control-Allow-Origin", "*");
                            headers.put("Content-Type", "application/json; charset=UTF-8");
                            InputStream is = new ByteArrayInputStream(resp.getBytes("UTF-8"));
                            return new WebResourceResponse("application/json", "UTF-8", 200, "OK", headers, is);
                        } catch (Exception e) {}
                    }

                    if (path != null && path.startsWith("/api/novel/chapter")) {
                        try {
                            String urlParam = uri.getQueryParameter("url");
                            String resp = NovelNativeFetcher.fetchChapter(urlParam != null ? urlParam : "");
                            Map<String, String> headers = new HashMap<String, String>();
                            headers.put("Access-Control-Allow-Origin", "*");
                            headers.put("Content-Type", "application/json; charset=UTF-8");
                            InputStream is = new ByteArrayInputStream(resp.getBytes("UTF-8"));
                            return new WebResourceResponse("application/json", "UTF-8", 200, "OK", headers, is);
                        } catch (Exception e) {}
                    }

                    if (path == null || path.isEmpty() || "/".equals(path)) {
                        path = "/index.html";
                    }
                    String assetPath = path.startsWith("/") ? path.substring(1) : path;
                    try {
                        InputStream is = getAssets().open(assetPath);
                        String mime = "text/html";
                        if (assetPath.endsWith(".js")) mime = "application/javascript";
                        else if (assetPath.endsWith(".css")) mime = "text/css";
                        else if (assetPath.endsWith(".png")) mime = "image/png";
                        else if (assetPath.endsWith(".jpg") || assetPath.endsWith(".jpeg")) mime = "image/jpeg";
                        else if (assetPath.endsWith(".svg")) mime = "image/svg+xml";
                        else if (assetPath.endsWith(".json")) mime = "application/json";
                        else if (assetPath.endsWith(".woff2")) mime = "font/woff2";
                        else if (assetPath.endsWith(".woff")) mime = "font/woff";
                        else if (assetPath.endsWith(".ttf")) mime = "font/ttf";
                        else if (assetPath.endsWith(".webp")) mime = "image/webp";
                        else if (assetPath.endsWith(".ico")) mime = "image/x-icon";

                        Map<String, String> headers = new HashMap<String, String>();
                        headers.put("Access-Control-Allow-Origin", "*");
                        return new WebResourceResponse(mime, "UTF-8", 200, "OK", headers, is);
                    } catch (Exception e) {}
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // Safeguard against black screen if Chromium renderer ever terminates
                try {
                    if (view != null) {
                        ViewGroup parent = (ViewGroup) view.getParent();
                        if (parent != null) {
                            parent.removeView(view);
                        }
                        view.destroy();
                    }
                    recreate();
                } catch (Exception e) {}
                return true;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                view.loadUrl(url);
                return true;
            }
        });
    }

    /**
     * Android Hardware Back Button:
     * Dispatches event to React frontend to close modals / navigate back.
     * If at root home screen, minimizes the app to background instead of abruptly killing it!
     */
    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }

        webView.evaluateJavascript(
            "(typeof window.onResonaBackPressed === 'function') ? window.onResonaBackPressed() : false;",
            new ValueCallback<String>() {
                @Override
                public void onReceiveValue(String value) {
                    if (!"true".equals(value)) {
                        // Frontend is already on home tab with no open modals. Minimize smoothly!
                        moveTaskToBack(true);
                    }
                }
            }
        );
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            onBackPressed();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onPause() {
        super.onPause();
        // DO NOT pause webView - allows seamless background playback
    }

    @Override
    protected void onStop() {
        super.onStop();
        // DO NOT stop webView
    }

    public static class BackgroundAudioWebView extends WebView {
        public BackgroundAudioWebView(Context context) {
            super(context);
        }

        @Override
        protected void onWindowVisibilityChanged(int visibility) {
            // CRITICAL: Always dispatch View.VISIBLE to internal Chromium engine.
            // This prevents Chromium from suspending HTML5 media streams and JavaScript timers
            // when the screen turns off, phone goes in pocket, or user minimizes app!
            super.onWindowVisibilityChanged(View.VISIBLE);
        }
    }

    @Override
    protected void onDestroy() {
        try {
            unregisterReceiver(widgetCommandReceiver);
        } catch (Exception e) {}

        if (novelTts != null) {
            try {
                novelTts.stop();
                novelTts.shutdown();
            } catch (Throwable t) {}
        }

        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
            } catch (Exception e) {}
        }
        super.onDestroy();
    }

    public class ResonaNativeBridge {
        private final Context context;

        public ResonaNativeBridge(Context ctx) {
            this.context = ctx;
        }

        @JavascriptInterface
        public boolean isNative() {
            return true;
        }

        @JavascriptInterface
        public boolean isNativeTtsAvailable() {
            return novelTts != null && isNovelTtsReady;
        }

        @JavascriptInterface
        public String getNativeTtsVoices() {
            org.json.JSONArray arr = new org.json.JSONArray();
            if (novelTts == null || !isNovelTtsReady || Build.VERSION.SDK_INT < 21) {
                return arr.toString();
            }
            try {
                java.util.Set<Voice> voices = novelTts.getVoices();
                if (voices == null) return arr.toString();
                java.util.List<Voice> jpVoices = new java.util.ArrayList<Voice>();
                for (Voice v : voices) {
                    if (v == null || v.getLocale() == null) continue;
                    String lang = v.getLocale().getLanguage();
                    if ("ja".equalsIgnoreCase(lang) || "jpn".equalsIgnoreCase(lang)) {
                        if (!v.isNetworkConnectionRequired() || v.getQuality() >= Voice.QUALITY_NORMAL) {
                            jpVoices.add(v);
                        }
                    }
                }
                java.util.Collections.sort(jpVoices, new java.util.Comparator<Voice>() {
                    @Override
                    public int compare(Voice a, Voice b) {
                        int netCmp = Boolean.compare(a.isNetworkConnectionRequired(), b.isNetworkConnectionRequired());
                        if (netCmp != 0) return netCmp;
                        return a.getName().compareToIgnoreCase(b.getName());
                    }
                });
                int idx = 1;
                for (Voice v : jpVoices) {
                    org.json.JSONObject item = new org.json.JSONObject();
                    String kind = v.isNetworkConnectionRequired() ? "オンライン高音質" : "端末内・オフライン";
                    item.put("name", "日本語 音声 " + idx + " (" + kind + ")");
                    item.put("voiceURI", v.getName());
                    item.put("lang", v.getLocale().toLanguageTag());
                    arr.put(item);
                    idx++;
                    if (idx > 16) break;
                }
            } catch (Throwable t) {}
            return arr.toString();
        }

        @JavascriptInterface
        public void speakNovelText(String text, float rate, float pitch, String utteranceId) {
            speakNovelTextWithVoiceAndVolume(text, rate, pitch, 1.0f, "", utteranceId);
        }

        @JavascriptInterface
        public void speakNovelTextWithVoice(String text, float rate, float pitch, String voiceName, String utteranceId) {
            speakNovelTextWithVoiceAndVolume(text, rate, pitch, 1.0f, voiceName, utteranceId);
        }

        @JavascriptInterface
        public void speakNovelTextWithVoiceAndVolume(String text, float rate, float pitch, float volume, String voiceName, String utteranceId) {
            if (novelTts == null || !isNovelTtsReady || text == null) return;
            try {
                novelTts.setSpeechRate(Math.max(0.5f, Math.min(2.5f, rate)));
                novelTts.setPitch(Math.max(0.5f, Math.min(2.0f, pitch)));
                float clampedVol = Math.max(0.0f, Math.min(1.0f, volume));
                if (Build.VERSION.SDK_INT >= 21 && voiceName != null && !voiceName.isEmpty()) {
                    try {
                        java.util.Set<Voice> voices = novelTts.getVoices();
                        if (voices != null) {
                            for (Voice v : voices) {
                                if (v != null && voiceName.equals(v.getName())) {
                                    novelTts.setVoice(v);
                                    break;
                                }
                            }
                        }
                    } catch (Throwable ignored) {}
                }
                if (Build.VERSION.SDK_INT >= 21) {
                    Bundle params = new Bundle();
                    params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, clampedVol);
                    novelTts.speak(text, TextToSpeech.QUEUE_FLUSH, params, utteranceId);
                } else {
                    HashMap<String, String> map = new HashMap<String, String>();
                    map.put(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, utteranceId);
                    map.put(TextToSpeech.Engine.KEY_PARAM_VOLUME, String.valueOf(clampedVol));
                    novelTts.speak(text, TextToSpeech.QUEUE_FLUSH, map);
                }
            } catch (Throwable t) {}
        }

        @JavascriptInterface
        public void stopNovelSpeech() {
            if (novelTts == null) return;
            try {
                novelTts.stop();
            } catch (Throwable t) {}
        }

        @JavascriptInterface
        public String searchYouTube(final String query) {
            // Android native HTTP query directly to YouTube - zero CORS, 100% reliable
            return YouTubeNativeSearcher.search(query);
        }

        @JavascriptInterface
        public String getSuggestions(final String query) {
            return YouTubeNativeSearcher.getSuggestions(query);
        }

        @JavascriptInterface
        public void setHideWidgetThumbnail(boolean hide) {
            ResonaMusicWidgetProvider.setHideThumbnail(context, hide);
            Intent intent = new Intent(context, BackgroundAudioService.class);
            intent.putExtra("hideThumbnail", hide);
            try {
                context.startService(intent);
            } catch (Throwable t) {}
        }

        @JavascriptInterface
        public void updatePlaybackState(
            String title,
            String artist,
            boolean isPlaying,
            String thumbnailUrl,
            long durationMs,
            long positionMs,
            boolean hideThumbnail
        ) {
            ResonaMusicWidgetProvider.setHideThumbnail(context, hideThumbnail);
            Intent intent = new Intent(context, BackgroundAudioService.class);
            intent.putExtra("title", title != null ? title : "Super Music");
            intent.putExtra("artist", artist != null ? artist : "");
            intent.putExtra("isPlaying", isPlaying);
            intent.putExtra("hideThumbnail", hideThumbnail);
            if (thumbnailUrl != null && !thumbnailUrl.isEmpty()) {
                intent.putExtra("thumbnail", thumbnailUrl);
            }
            if (durationMs > 0) {
                intent.putExtra("durationMs", durationMs);
            }
            if (positionMs >= 0) {
                intent.putExtra("positionMs", positionMs);
            }
            try {
                context.startService(intent);
            } catch (Exception e) {
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        context.startForegroundService(intent);
                    }
                } catch (Exception ex) {}
            }
            ResonaMusicWidgetProvider.updateWidget(context, title, artist, isPlaying);
        }

        @JavascriptInterface
        public boolean pinHomeWidget() {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                try {
                    AppWidgetManager appWidgetManager = AppWidgetManager.getInstance(context);
                    ComponentName provider = new ComponentName(context, ResonaMusicWidgetProvider.class);
                    if (appWidgetManager != null && appWidgetManager.isRequestPinAppWidgetSupported()) {
                        return appWidgetManager.requestPinAppWidget(provider, null, null);
                    }
                } catch (Exception e) {}
            }
            return false;
        }

        @JavascriptInterface
        public void updateNotification(String title, String artist) {
            Intent intent = new Intent(context, BackgroundAudioService.class);
            intent.putExtra("title", title);
            intent.putExtra("artist", artist);
            try {
                context.startService(intent);
            } catch (Exception e) {}
        }

        @JavascriptInterface
        public void updateWidgetState(String title, String artist, boolean isPlaying) {
            ResonaMusicWidgetProvider.updateWidget(context, title, artist, isPlaying);
        }

        @JavascriptInterface
        public void toast(String message) {
            Toast.makeText(context, message, Toast.LENGTH_SHORT).show();
        }

        @JavascriptInterface
        public String getAppVersionInfo() {
            try {
                PackageInfo pInfo = context.getPackageManager().getPackageInfo(context.getPackageName(), 0);
                long vCode = (Build.VERSION.SDK_INT >= 28) ? pInfo.getLongVersionCode() : (long) pInfo.versionCode;
                String vName = pInfo.versionName != null ? pInfo.versionName : "1.1.0";
                org.json.JSONObject obj = new org.json.JSONObject();
                obj.put("versionCode", vCode);
                obj.put("versionName", vName);
                return obj.toString();
            } catch (Throwable t) {
                return "{\"versionCode\":110,\"versionName\":\"1.1.0\"}";
            }
        }

        @JavascriptInterface
        public String checkAppUpdate(String url) {
            return AppUpdater.fetchJson(url, null);
        }

        @JavascriptInterface
        public String checkAppUpdateWithToken(String url, String authToken) {
            return AppUpdater.fetchJson(url, authToken);
        }

        @JavascriptInterface
        public boolean canInstallPackages() {
            if (Build.VERSION.SDK_INT >= 26) {
                try {
                    return context.getPackageManager().canRequestPackageInstalls();
                } catch (Throwable t) {
                    return false;
                }
            }
            return true;
        }

        @JavascriptInterface
        public void openInstallPermissionSettings() {
            if (Build.VERSION.SDK_INT >= 26) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES);
                            intent.setData(Uri.parse("package:" + context.getPackageName()));
                            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(intent);
                        } catch (Throwable t) {}
                    }
                });
            }
        }

        @JavascriptInterface
        public void downloadAndInstallUpdate(String apkUrl, String versionName) {
            if (apkUrl == null || apkUrl.isEmpty()) return;
            AppUpdater.downloadAndInstall(MainActivity.this, webView, apkUrl, versionName, null);
        }

        @JavascriptInterface
        public void downloadAndInstallUpdateWithToken(String apkUrl, String versionName, String authToken) {
            if (apkUrl == null || apkUrl.isEmpty()) return;
            AppUpdater.downloadAndInstall(MainActivity.this, webView, apkUrl, versionName, authToken);
        }
    }
}
