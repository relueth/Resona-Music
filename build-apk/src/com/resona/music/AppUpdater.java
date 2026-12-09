package com.resona.music;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.webkit.WebView;

import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Native HTTPS update checker and APK downloader/installer for Resona Music.
 * Supports public & PRIVATE GitHub Releases (Fine-grained PAT) and custom version.json manifests.
 * Automatically drops Authorization header on cross-host redirects (e.g. GitHub -> S3 signed URL).
 */
public class AppUpdater {

    private static final int MAX_REDIRECTS = 6;
    private static final int CONNECT_TIMEOUT_MS = 12000;
    private static final int READ_TIMEOUT_MS = 30000;

    private static HttpURLConnection openFollowingRedirects(String urlStr, String acceptHeader, String authToken) throws Exception {
        String currentUrl = urlStr;
        String initialHost = new URL(urlStr).getHost();
        for (int i = 0; i < MAX_REDIRECTS; i++) {
            URL url = new URL(currentUrl);
            boolean isSameHost = initialHost != null && initialHost.equalsIgnoreCase(url.getHost());
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(CONNECT_TIMEOUT_MS);
            conn.setReadTimeout(READ_TIMEOUT_MS);
            conn.setRequestProperty("User-Agent", "ResonaMusic-Android/1.1");
            if (acceptHeader != null) {
                conn.setRequestProperty("Accept", acceptHeader);
            }
            // Only send Bearer token to the initial API host; drop on cross-host signed redirects (S3/Blob)
            if (isSameHost && authToken != null && !authToken.trim().isEmpty()) {
                conn.setRequestProperty("Authorization", "Bearer " + authToken.trim());
                conn.setRequestProperty("X-GitHub-Api-Version", "2022-11-28");
            }
            conn.connect();

            int code = conn.getResponseCode();
            if (code == HttpURLConnection.HTTP_MOVED_PERM
                || code == HttpURLConnection.HTTP_MOVED_TEMP
                || code == HttpURLConnection.HTTP_SEE_OTHER
                || code == 307
                || code == 308) {
                String location = conn.getHeaderField("Location");
                conn.disconnect();
                if (location == null || location.isEmpty()) {
                    throw new Exception("Redirect without Location header");
                }
                URL next = new URL(url, location);
                currentUrl = next.toExternalForm();
                continue;
            }
            return conn;
        }
        throw new Exception("Too many redirects");
    }

    public static String fetchJson(String urlStr) {
        return fetchJson(urlStr, null);
    }

    public static String fetchJson(String urlStr, String authToken) {
        HttpURLConnection conn = null;
        try {
            conn = openFollowingRedirects(urlStr, "application/vnd.github+json, application/json", authToken);
            int code = conn.getResponseCode();
            InputStream is = (code >= 200 && code < 300) ? conn.getInputStream() : conn.getErrorStream();
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            if (is != null) {
                byte[] buf = new byte[4096];
                int n;
                while ((n = is.read(buf)) != -1) {
                    baos.write(buf, 0, n);
                }
                is.close();
            }
            String body = baos.toString("UTF-8");
            if (code < 200 || code >= 300) {
                JSONObject err = new JSONObject();
                err.put("__status", code);
                err.put("__error", "HTTP " + code + ": " + (body.length() > 140 ? body.substring(0, 140) : body));
                return err.toString();
            }
            return body;
        } catch (Exception e) {
            try {
                JSONObject err = new JSONObject();
                err.put("__error", e.getMessage() != null ? e.getMessage() : "ネットワークエラー");
                return err.toString();
            } catch (Exception ex) {
                return "{\"__error\":\"ネットワークエラー\"}";
            }
        } finally {
            if (conn != null) {
                try {
                    conn.disconnect();
                } catch (Throwable t) {}
            }
        }
    }

    private static void emitProgress(final Activity activity, final WebView webView, final int percent, final String status, final String message) {
        if (activity == null || webView == null) return;
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    String safeStatus = JSONObject.quote(status);
                    String safeMsg = JSONObject.quote(message != null ? message : "");
                    String js = "window.onResonaUpdateProgress && window.onResonaUpdateProgress("
                        + percent + "," + safeStatus + "," + safeMsg + ");";
                    webView.evaluateJavascript(js, null);
                } catch (Throwable t) {}
            }
        });
    }

    public static void downloadAndInstall(final Activity activity, final WebView webView, final String apkUrl, final String versionName) {
        downloadAndInstall(activity, webView, apkUrl, versionName, null);
    }

    public static void downloadAndInstall(final Activity activity, final WebView webView, final String apkUrl, final String versionName, final String authToken) {
        Thread t = new Thread(new Runnable() {
            @Override
            public void run() {
                HttpURLConnection conn = null;
                try {
                    emitProgress(activity, webView, 0, "downloading", "ダウンロードを開始しています...");
                    String accept = (authToken != null && !authToken.trim().isEmpty() && apkUrl.contains("api.github.com"))
                        ? "application/octet-stream"
                        : "application/vnd.android.package-archive, application/octet-stream, */*";
                    conn = openFollowingRedirects(apkUrl, accept, authToken);
                    int code = conn.getResponseCode();
                    if (code < 200 || code >= 300) {
                        emitProgress(activity, webView, -1, "error", "APKの取得に失敗しました (HTTP " + code + ")");
                        return;
                    }

                    long totalBytes = conn.getContentLength();
                    File updatesDir = new File(activity.getCacheDir(), "updates");
                    if (!updatesDir.exists()) {
                        updatesDir.mkdirs();
                    }

                    String fileName = "resona-update.apk";
                    File apkFile = new File(updatesDir, fileName);
                    if (apkFile.exists()) {
                        apkFile.delete();
                    }

                    InputStream in = new BufferedInputStream(conn.getInputStream());
                    FileOutputStream out = new FileOutputStream(apkFile);
                    byte[] buffer = new byte[16384];
                    long downloaded = 0;
                    int lastPercent = -1;
                    int read;
                    while ((read = in.read(buffer)) != -1) {
                        out.write(buffer, 0, read);
                        downloaded += read;
                        if (totalBytes > 0) {
                            int pct = (int) Math.min(99, (downloaded * 100L) / totalBytes);
                            if (pct != lastPercent) {
                                lastPercent = pct;
                                emitProgress(activity, webView, pct, "downloading", "ダウンロード中... " + pct + "%");
                            }
                        }
                    }
                    out.flush();
                    out.close();
                    in.close();

                    if (apkFile.length() < 65536) {
                        emitProgress(activity, webView, -1, "error", "ダウンロードしたファイルが破損しています");
                        return;
                    }
                    byte[] magic = new byte[4];
                    FileInputStream fis = new FileInputStream(apkFile);
                    int magicRead = fis.read(magic);
                    fis.close();
                    if (magicRead < 4 || magic[0] != 0x50 || magic[1] != 0x4B || magic[2] != 0x03 || magic[3] != 0x04) {
                        emitProgress(activity, webView, -1, "error", "有効なAPKファイルではありません（トークン権限を確認してください）");
                        return;
                    }

                    emitProgress(activity, webView, 100, "installing", "インストーラーを起動しています...");

                    activity.runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            try {
                                Uri apkUri = ApkUpdateFileProvider.getUriForUpdateFile(fileName);
                                Intent installIntent = new Intent(Intent.ACTION_VIEW);
                                installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                                installIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                                if (Build.VERSION.SDK_INT >= 24) {
                                    installIntent.putExtra(Intent.EXTRA_NOT_UNKNOWN_SOURCE, true);
                                }
                                activity.startActivity(installIntent);
                            } catch (Exception ex) {
                                emitProgress(activity, webView, -1, "error", "インストーラーの起動に失敗しました: " + ex.getMessage());
                            }
                        }
                    });
                } catch (Exception e) {
                    emitProgress(activity, webView, -1, "error", "ダウンロードに失敗しました: " + e.getMessage());
                } finally {
                    if (conn != null) {
                        try {
                            conn.disconnect();
                        } catch (Throwable t) {}
                    }
                }
            }
        }, "ResonaApkUpdater");
        t.setDaemon(true);
        t.start();
    }
}
