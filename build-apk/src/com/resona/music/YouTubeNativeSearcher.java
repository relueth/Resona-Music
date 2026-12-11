package com.resona.music;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

public class YouTubeNativeSearcher {
    private static final String USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

    public static String search(String query) {
        return search(query, false, false);
    }

    public static String search(String query, boolean liveOnly) {
        return search(query, liveOnly, false);
    }

    public static String search(String query, boolean liveOnly, boolean sortByDate) {
        try {
            String encoded = URLEncoder.encode(query, "UTF-8");
            String urlStr = "https://www.youtube.com/results?search_query=" + encoded;
            if (liveOnly) {
                urlStr += "&sp=EgJAAQ%253D%253D";
            } else if (sortByDate) {
                urlStr += "&sp=CAI%253D";
            }
            URL url = new URL(urlStr);
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setRequestProperty("User-Agent", USER_AGENT);
            conn.setRequestProperty("Accept-Language", "ja,en-US;q=0.9,en;q=0.8");
            conn.setConnectTimeout(6000);
            conn.setReadTimeout(6000);

            BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream(), "UTF-8"));
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
            reader.close();
            conn.disconnect();

            String html = sb.toString();
            JSONArray results = new JSONArray();

            Pattern p = Pattern.compile("var\\s+ytInitialData\\s*=\\s*(\\{.+?\\});</script>");
            Matcher m = p.matcher(html);
            if (m.find()) {
                String jsonStr = m.group(1);
                JSONObject root = new JSONObject(jsonStr);
                JSONObject contents = root.optJSONObject("contents");
                if (contents != null) {
                    JSONObject twoCol = contents.optJSONObject("twoColumnSearchResultsRenderer");
                    if (twoCol != null) {
                        JSONObject primary = twoCol.optJSONObject("primaryContents");
                        if (primary != null) {
                            JSONObject sectionList = primary.optJSONObject("sectionListRenderer");
                            if (sectionList != null) {
                                JSONArray secContents = sectionList.optJSONArray("contents");
                                if (secContents != null) {
                                    for (int i = 0; i < secContents.length(); i++) {
                                        JSONObject sec = secContents.optJSONObject(i);
                                        if (sec == null) continue;
                                        JSONObject itemSection = sec.optJSONObject("itemSectionRenderer");
                                        if (itemSection == null) continue;
                                        JSONArray items = itemSection.optJSONArray("contents");
                                        if (items == null) continue;

                                        for (int j = 0; j < items.length(); j++) {
                                            JSONObject item = items.optJSONObject(j);
                                            if (item == null) continue;
                                            JSONObject vr = item.optJSONObject("videoRenderer");
                                            if (vr == null) continue;

                                            String videoId = vr.optString("videoId");
                                            if (videoId == null || videoId.isEmpty()) continue;

                                            String title = "Unknown Title";
                                            JSONObject titleObj = vr.optJSONObject("title");
                                            if (titleObj != null) {
                                                JSONArray runs = titleObj.optJSONArray("runs");
                                                if (runs != null && runs.length() > 0) {
                                                    title = runs.optJSONObject(0).optString("text", title);
                                                }
                                            }

                                            String artist = "YouTube Artist";
                                            JSONObject owner = vr.optJSONObject("ownerText");
                                            if (owner != null) {
                                                JSONArray runs = owner.optJSONArray("runs");
                                                if (runs != null && runs.length() > 0) {
                                                    artist = runs.optJSONObject(0).optString("text", artist);
                                                }
                                            }

                                            String rawDuration = "";
                                            JSONObject lenObj = vr.optJSONObject("lengthText");
                                            if (lenObj != null) {
                                                rawDuration = lenObj.optString("simpleText", "");
                                            }

                                            String viewCountText = "";
                                            JSONObject vcObj = vr.optJSONObject("viewCountText");
                                            if (vcObj != null) {
                                                viewCountText = vcObj.optString("simpleText", "");
                                                if (viewCountText.isEmpty()) {
                                                    JSONArray vcRuns = vcObj.optJSONArray("runs");
                                                    if (vcRuns != null) {
                                                        StringBuilder vcb = new StringBuilder();
                                                        for (int r = 0; r < vcRuns.length(); r++) {
                                                            JSONObject ro = vcRuns.optJSONObject(r);
                                                            if (ro != null) vcb.append(ro.optString("text", ""));
                                                        }
                                                        viewCountText = vcb.toString();
                                                    }
                                                }
                                            }

                                            boolean isLive = liveOnly;
                                            if (!isLive) {
                                                JSONArray badges = vr.optJSONArray("badges");
                                                if (badges != null) {
                                                    for (int b = 0; b < badges.length(); b++) {
                                                        JSONObject bo = badges.optJSONObject(b);
                                                        if (bo == null) continue;
                                                        JSONObject mbr = bo.optJSONObject("metadataBadgeRenderer");
                                                        if (mbr != null) {
                                                            String style = mbr.optString("style", "");
                                                            String label = mbr.optString("label", "");
                                                            if ("BADGE_STYLE_TYPE_LIVE_NOW".equals(style)
                                                                || "LIVE".equalsIgnoreCase(label)
                                                                || "ライブ".equals(label)) {
                                                                isLive = true;
                                                                break;
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                            if (!isLive) {
                                                JSONArray overlays = vr.optJSONArray("thumbnailOverlays");
                                                if (overlays != null) {
                                                    for (int o = 0; o < overlays.length(); o++) {
                                                        JSONObject oo = overlays.optJSONObject(o);
                                                        if (oo == null) continue;
                                                        JSONObject tsr = oo.optJSONObject("thumbnailOverlayTimeStatusRenderer");
                                                        if (tsr != null && "LIVE".equalsIgnoreCase(tsr.optString("style", ""))) {
                                                            isLive = true;
                                                            break;
                                                        }
                                                    }
                                                }
                                            }
                                            if (!isLive && rawDuration.isEmpty() && (viewCountText.contains("視聴中") || viewCountText.toLowerCase().contains("watching"))) {
                                                isLive = true;
                                            }

                                            String durationText = isLive ? "LIVE" : (rawDuration.isEmpty() ? "3:30" : rawDuration);
                                            int durationSeconds = isLive ? 0 : parseDurationToSeconds(durationText);

                                            String publishedTimeText = "";
                                            JSONObject ptObj = vr.optJSONObject("publishedTimeText");
                                            if (ptObj != null) {
                                                publishedTimeText = ptObj.optString("simpleText", "");
                                            }
                                            String lowerTitle = title.toLowerCase();
                                            boolean hasArchiveKeyword = lowerTitle.contains("ライブ")
                                                || lowerTitle.contains("live")
                                                || lowerTitle.contains("歌枠")
                                                || lowerTitle.contains("生放送")
                                                || lowerTitle.contains("配信")
                                                || lowerTitle.contains("アーカイブ")
                                                || lowerTitle.contains("ツアー")
                                                || lowerTitle.contains("concert")
                                                || lowerTitle.contains("tour")
                                                || lowerTitle.contains("stream");
                                            boolean isLiveArchive = !isLive && (
                                                publishedTimeText.contains("配信済み")
                                                || publishedTimeText.toLowerCase().contains("streamed")
                                                || (durationSeconds >= 1200 && hasArchiveKeyword)
                                            );

                                            JSONObject trackObj = new JSONObject();
                                            trackObj.put("id", "yt-" + videoId);
                                            trackObj.put("youtubeId", videoId);
                                            trackObj.put("title", title);
                                            trackObj.put("artist", artist);
                                            trackObj.put("album", isLive ? "YouTube Live" : (isLiveArchive ? "YouTube Live Archive" : "YouTube Stream"));
                                            trackObj.put("duration", durationSeconds);
                                            trackObj.put("durationText", durationText);
                                            trackObj.put("thumbnail", "https://i.ytimg.com/vi/" + videoId + "/hqdefault.jpg");
                                            trackObj.put("genre", (isLive || isLiveArchive) ? "YouTube Live" : "YouTube");
                                            trackObj.put("energy", "mid");
                                            trackObj.put("audioBitrate", isLive ? "YouTube Live Stream" : (isLiveArchive ? "YouTube Live Archive" : "256kbps (Direct Master)"));
                                            if (!viewCountText.isEmpty()) {
                                                trackObj.put("viewCountText", viewCountText);
                                            }
                                            if (!publishedTimeText.isEmpty()) {
                                                trackObj.put("publishedTimeText", publishedTimeText);
                                            }
                                            trackObj.put("isLive", isLive);
                                            trackObj.put("isLiveArchive", isLiveArchive);

                                            results.put(trackObj);
                                            if (results.length() >= 25) break;
                                        }
                                        if (results.length() >= 25) break;
                                    }
                                }
                            }
                        }
                    }
                }
            }
            return results.toString();
        } catch (Exception e) {
            return "[]";
        }
    }

    private static int parseDurationToSeconds(String dur) {
        try {
            String[] parts = dur.split(":");
            if (parts.length == 2) {
                return Integer.parseInt(parts[0]) * 60 + Integer.parseInt(parts[1]);
            } else if (parts.length == 3) {
                return Integer.parseInt(parts[0]) * 3600 + Integer.parseInt(parts[1]) * 60 + Integer.parseInt(parts[2]);
            }
        } catch (Exception e) {}
        return 210;
    }

    public static String getSuggestions(String query) {
        try {
            String encoded = URLEncoder.encode(query, "UTF-8");
            URL url = new URL("https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=" + encoded);
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setRequestProperty("User-Agent", USER_AGENT);
            conn.setConnectTimeout(4000);
            conn.setReadTimeout(4000);

            BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream(), "UTF-8"));
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
            reader.close();
            conn.disconnect();

            JSONArray arr = new JSONArray(sb.toString());
            if (arr.length() > 1) {
                return arr.getJSONArray(1).toString();
            }
        } catch (Exception e) {}
        return "[]";
    }
}
